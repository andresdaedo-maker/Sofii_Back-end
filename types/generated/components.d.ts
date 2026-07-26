import type { Schema, Struct } from '@strapi/strapi';

export interface OrderProductItem extends Struct.ComponentSchema {
  collectionName: 'components_order_product_items';
  info: {
    displayName: 'ProductItem';
  };
  attributes: {
    product: Schema.Attribute.Relation<'oneToOne', 'api::product.product'>;
    quantity: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<1>;
    subtotal: Schema.Attribute.Decimal;
    unit_price: Schema.Attribute.Decimal;
  };
}

declare module '@strapi/strapi' {
  export module Public {
    export interface ComponentSchemas {
      'order.product-item': OrderProductItem;
    }
  }
}
