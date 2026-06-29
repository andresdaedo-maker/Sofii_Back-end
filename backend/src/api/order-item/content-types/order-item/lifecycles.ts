export default {
  async beforeCreate(event: any) {
    const { data } = event.params;
    
    if (!data.unit_price && data.product) {
      const product = await strapi.db.query('api::product.product').findOne({
        where: { id: data.product },
      });
      
      if (product) {
        data.unit_price = product.price;
      }
    }
    
    if (data.quantity && data.unit_price) {
      data.subtotal = data.quantity * data.unit_price;
    }
  },

  async beforeUpdate(event: any) {
    const { data } = event.params;
    
    if (data.quantity || data.unit_price) {
      const existing = await strapi.db.query('api::order-item.order-item').findOne({
        where: { id: event.params.where.id },
      });
      
      const quantity = data.quantity || existing.quantity;
      const unit_price = data.unit_price || existing.unit_price;
      
      data.subtotal = quantity * unit_price;
    }
  },
};