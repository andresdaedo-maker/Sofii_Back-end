export default {
  async beforeCreate(event: any) {
    const { data } = event.params;
    
    if (!data.total && data.order_items?.length > 0) {
      data.total = data.order_items.reduce((sum: number, item: any) => {
        return sum + (item.subtotal || (item.quantity * item.unit_price) || 0);
      }, 0);
    }
  },

  async beforeUpdate(event: any) {
    const { data } = event.params;
    
    
    if (data.total === undefined && data.order_items?.length > 0) {
      data.total = data.order_items.reduce((sum: number, item: any) => {
        return sum + (item.subtotal || (item.quantity * item.unit_price) || 0);
      }, 0);
    }
  },
};