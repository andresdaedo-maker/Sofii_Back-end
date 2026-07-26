export default {
  async beforeCreate(event: any) {
    const { data } = event.params;
    
    if (!data.unit_price && data.product) {
      // Maneja tanto ID directo (número) como objeto { id: number }
      const productId = typeof data.product === 'object' 
        ? (data.product.id || data.product.connect?.[0]?.id) 
        : data.product;
      
      if (productId) {
        const product = await strapi.db.query('api::product.product').findOne({
          where: { id: productId },
        });
        
        if (product) {
          data.unit_price = product.price;
        }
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