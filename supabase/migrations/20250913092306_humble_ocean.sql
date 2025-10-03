/*
  # Ensure Products Are Always Visible

  1. Security
    - Drop all existing conflicting policies on products table
    - Create simple policy that allows everyone to read products
    - Ensure products are accessible to all user types (anon, authenticated, public)

  2. Sample Data
    - Insert sample products if none exist
    - Ensure products table has data for testing

  3. Admin Access
    - Ensure admin can manage all products
*/

-- Drop all existing policies on products table to avoid conflicts
DROP POLICY IF EXISTS "products_anon_select" ON products;
DROP POLICY IF EXISTS "products_auth_all" ON products;
DROP POLICY IF EXISTS "products_auth_select" ON products;
DROP POLICY IF EXISTS "products_public_select" ON products;
DROP POLICY IF EXISTS "Enable read access for all users" ON products;
DROP POLICY IF EXISTS "Enable all operations for authenticated users" ON products;

-- Create a single, simple policy for products that allows everyone to read
CREATE POLICY "products_universal_read" ON products
  FOR SELECT
  TO public
  USING (true);

-- Allow authenticated users to insert/update/delete (for admin)
CREATE POLICY "products_admin_write" ON products
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Ensure RLS is enabled
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Insert sample products if table is empty
INSERT INTO products (name, description, price, image_url) 
SELECT * FROM (VALUES
  ('Professional Screwdriver Set', 'High-quality precision screwdriver kit with multiple sizes for automotive work. Includes Phillips, flathead, and Torx drivers.', 800, 'https://images.pexels.com/photos/162553/keys-workshop-mechanic-tools-162553.jpeg'),
  ('Adjustable Wrench Kit', 'Professional adjustable wrench set for various automotive applications. Durable chrome finish with comfortable grip.', 1200, 'https://images.pexels.com/photos/209235/pexels-photo-209235.jpeg'),
  ('Digital Tire Pressure Gauge', 'Accurate digital tire pressure measurement tool for optimal performance. Easy-to-read LCD display.', 500, 'https://images.pexels.com/photos/13861/IMG_3496.jpg'),
  ('Hydraulic Car Jack', 'Heavy-duty hydraulic jack for safe vehicle lifting. Professional grade with safety features.', 3500, 'https://images.pexels.com/photos/279906/pexels-photo-279906.jpeg'),
  ('Complete Socket Set', 'Comprehensive socket set with ratchet and extensions. Includes metric and standard sizes.', 1500, 'https://images.pexels.com/photos/209235/pexels-photo-209235.jpeg')
) AS v(name, description, price, image_url)
WHERE NOT EXISTS (SELECT 1 FROM products LIMIT 1);

-- Grant necessary permissions
GRANT SELECT ON products TO anon;
GRANT SELECT ON products TO authenticated;
GRANT ALL ON products TO authenticated;