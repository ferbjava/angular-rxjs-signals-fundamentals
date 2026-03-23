import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import {
  catchError,
  filter,
  map,
  Observable,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { Product, Results } from './product';
import { HttpErrorService } from '../utilities/http-error.service';
import { ReviewService } from '../reviews/review.service';
import { Review } from '../reviews/review';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private productsUrl = 'api/products';
  private http = inject(HttpClient);
  private errorService = inject(HttpErrorService);
  private reviewService = inject(ReviewService);

  selectedProductId = signal<number | undefined>(undefined);

  private productsResults$ = this.http.get<Product[]>(this.productsUrl).pipe(
    map((p) => ({ data: p }) as Results<Product[]>),
    tap((p) => console.log(JSON.stringify(p))),
    shareReplay(1),
    catchError((err) =>
      of({
        data: [],
        error: this.errorService.formatError(err),
      } as Results<Product[]>),
    ),
  );

  private productsResults = toSignal(this.productsResults$, {
    initialValue: { data: [] } as Results<Product[]>,
  });

  products = computed(() => this.productsResults().data);
  productsError = computed(() => this.productsResults().error);

  // products = toSignal(this.products$, { initialValue: [] as Product[] });
  // products = computed(() => {
  //   try {
  //     return toSignal(this.products$, { initialValue: [] as Product[]})();
  //   } catch (error) {
  //     return [] as Product[];
  //   }
  // });

  private productResults$ = toObservable(this.selectedProductId).pipe(
    filter(Boolean),
    switchMap((id) => {
      const url = this.productsUrl + '/' + id;
      return this.http.get<Product>(url).pipe(
        switchMap((product) => this.getProductWithReview(product)),
        catchError((err) =>
          of({
            error: this.errorService.formatError(err),
          } as Results<Product>),
        ),
      );
    }),
    map((product) => ({ data: product }) as Results<Product>),
  );

  private productResults = toSignal(this.productResults$);

  product = computed(() => this.productResults()?.data);
  productError = computed(() => this.productResults()?.error);


  // product$ = combineLatest([
  //   this.productSelected$,
  //   this.products$])
  //   .pipe(
  //     map(([selectedProductId, products]) =>
  //       products.find((p) => p.id === selectedProductId)),
  //     filter(Boolean),
  //     switchMap((product) => this.getProductWithReview(product)),
  //     catchError((err) => this.handleError(err)),
  //   );

  productSelected(selectedProductId: number): void {
    this.selectedProductId.set(selectedProductId);
  }

  getProductWithReview(product: Product): Observable<Product> {
    if (product.hasReviews) {
      return this.http
        .get<Review[]>(this.reviewService.getReviewUrl(product.id))
        .pipe(map((reviews) => ({ ...product, reviews }) as Product));
    } else {
      return of(product);
    }
  }

  private handleError(err: HttpErrorResponse): Observable<never> {
    const formattedMessage = this.errorService.formatError(err);
    return throwError(() => formattedMessage);
    // return formattedMessage;
  }
}
