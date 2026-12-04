// Cart logic for Loop of Love, stored in localStorage.
// Each line is identified by product id + size + colour, so the same product
// in a different size or colour becomes its own cart line.
const CART_KEY = "loopOfLoveCart";

const Cart = {
  load() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch (err) {
      return [];
    }
  },

  save(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  },

  // Add one unit of a product with the chosen size and colour
  add(productId, size, color) {
    const items = this.load();
    const found = items.find(i =>
      i.id === productId && i.size === size && i.color === color
    );
    if (found) {
      found.qty += 1;
    } else {
      items.push({ id: productId, size, color, qty: 1 });
    }
    this.save(items);
  },

  // Change quantity of a specific line by delta; removes the line at 0
  change(index, delta) {
    const items = this.load();
    if (!items[index]) return;
    items[index].qty += delta;
    if (items[index].qty <= 0) items.splice(index, 1);
    this.save(items);
  },

  // Remove a specific line by its index
  remove(index) {
    const items = this.load();
    items.splice(index, 1);
    this.save(items);
  },

  clear() {
    localStorage.removeItem(CART_KEY);
  },

  count() {
    return this.load().reduce((sum, item) => sum + item.qty, 0);
  },

  total() {
    return this.load().reduce((sum, item) => {
      const product = PRODUCTS.find(p => p.id === item.id);
      return product ? sum + product.price * item.qty : sum;
    }, 0);
  }
};