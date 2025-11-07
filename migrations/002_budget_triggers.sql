-- 创建函数：计算行程的实际花费
CREATE OR REPLACE FUNCTION calculate_trip_actual_spent(trip_uuid UUID)
RETURNS DECIMAL(10, 2) AS $$
BEGIN
  RETURN COALESCE(
    (SELECT SUM(amount) FROM public.expenses WHERE trip_id = trip_uuid),
    0
  );
END;
$$ LANGUAGE plpgsql;

-- 创建函数：计算行程的预算剩余
CREATE OR REPLACE FUNCTION calculate_trip_budget_remaining(trip_uuid UUID)
RETURNS DECIMAL(10, 2) AS $$
DECLARE
  trip_budget DECIMAL(10, 2);
  actual_spent DECIMAL(10, 2);
BEGIN
  SELECT budget, actual_spent INTO trip_budget, actual_spent
  FROM public.trips
  WHERE id = trip_uuid;
  
  IF trip_budget IS NULL THEN
    RETURN NULL;
  END IF;
  
  RETURN trip_budget - COALESCE(actual_spent, 0);
END;
$$ LANGUAGE plpgsql;

-- 创建触发器：当费用变化时自动更新行程的实际花费和预算剩余
CREATE OR REPLACE FUNCTION update_trip_budget_on_expense_change()
RETURNS TRIGGER AS $$
DECLARE
  affected_trip_id UUID;
BEGIN
  -- 确定受影响的行程 ID
  IF TG_OP = 'DELETE' THEN
    affected_trip_id := OLD.trip_id;
  ELSE
    affected_trip_id := NEW.trip_id;
  END IF;
  
  -- 更新行程的实际花费和预算剩余
  UPDATE public.trips
  SET 
    actual_spent = calculate_trip_actual_spent(affected_trip_id),
    budget_remaining = calculate_trip_budget_remaining(affected_trip_id),
    updated_at = TIMEZONE('utc'::text, NOW())
  WHERE id = affected_trip_id;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 为费用表添加触发器
DROP TRIGGER IF EXISTS trigger_update_trip_budget_on_expense ON public.expenses;
CREATE TRIGGER trigger_update_trip_budget_on_expense
  AFTER INSERT OR UPDATE OR DELETE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION update_trip_budget_on_expense_change();

-- 创建函数：初始化新行程的预算剩余
CREATE OR REPLACE FUNCTION initialize_trip_budget_remaining()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.budget IS NOT NULL THEN
    NEW.budget_remaining := NEW.budget;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为行程表添加触发器
DROP TRIGGER IF EXISTS trigger_initialize_trip_budget ON public.trips;
CREATE TRIGGER trigger_initialize_trip_budget
  BEFORE INSERT ON public.trips
  FOR EACH ROW EXECUTE FUNCTION initialize_trip_budget_remaining();

