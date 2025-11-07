-- 修复坐标字段精度问题
-- 原精度 DECIMAL(10, 8) 只能支持 -99.99999999 到 99.99999999
-- 经度需要支持 -180 到 180，所以需要至少 3 位整数部分
-- 纬度需要支持 -90 到 90，需要 2 位整数部分
-- 修改为 DECIMAL(11, 8) 可以支持 -999.99999999 到 999.99999999（足够覆盖所有经纬度）

-- 注意：如果表中有数据，可能需要先备份
-- 修改 trip_items 表的坐标字段精度
DO $$ 
BEGIN
  -- 检查字段是否存在
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'trip_items' 
    AND column_name = 'latitude'
  ) THEN
    ALTER TABLE public.trip_items 
      ALTER COLUMN latitude TYPE DECIMAL(11, 8);
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'trip_items' 
    AND column_name = 'longitude'
  ) THEN
    ALTER TABLE public.trip_items 
      ALTER COLUMN longitude TYPE DECIMAL(11, 8);
  END IF;
END $$;

