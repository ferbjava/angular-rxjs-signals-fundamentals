import { computed, effect, Injectable, signal } from "@angular/core";
import { CartItem } from "./cart";
import { Product } from "../products/product";
import { isNgTemplate } from "@angular/compiler";

@Injectable({
  providedIn: 'root'
})
export class CartService {
  cartItems = signal<CartItem[]>([]);
  cartCount = computed(() => this.cartItems()
    .reduce((qty, item) => qty + item.quantity, 0));
  subtotal = computed(() => this.cartItems()
    .reduce((total, item) => total + item.quantity * item.product.price, 0));
  deliveryFee = computed<number>(() => this.subtotal() < 50 ? 5.99 : 0);
  tax = computed<number>(() => Math.round(this.subtotal() * 10.75) / 100);
  totalPrice = computed(() => this.subtotal() + this.deliveryFee() + this.tax()); 
  


  eLenght = effect(() => console.log('Cart array lenght: ' + this.cartItems().length));

  addToCart(product: Product): void {
    this.cartItems.update(items => {
      const existingItem = items.find(item => item.product.id === product.id);
      if (existingItem) {
        return items.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...items, { product, quantity: 1 } as CartItem];
    });
  }

  removeFromCart(cartItem: CartItem): void {
    this.cartItems.update(items => items.filter(item => item.product.id !== cartItem.product.id));
  };

  updateQuantity(cartItem: CartItem, quantity: number): void {
    this.cartItems.update(items => 
      items.map(item => item.product.id === cartItem.product.id ? {...item, quantity}: item)
    );
  };
}
