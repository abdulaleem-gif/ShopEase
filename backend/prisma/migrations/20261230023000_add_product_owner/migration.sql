ALTER TABLE products
ADD COLUMN owner_admin_id INTEGER;

CREATE INDEX products_owner_admin_idx
ON products(owner_admin_id);

ALTER TABLE products
ADD CONSTRAINT products_owner_admin_id_fkey
FOREIGN KEY (owner_admin_id)
REFERENCES users(user_id)
ON DELETE NO ACTION
ON UPDATE NO ACTION;
