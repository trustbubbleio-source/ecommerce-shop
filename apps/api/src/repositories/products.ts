import {
  PRODUCTS,
  PRODUCT_CATEGORIES,
  PRODUCT_SERIES,
  PRODUCT_SETS,
  computeCatalogStats,
  type CreateProductInput,
  type Product,
} from '@akknerds/shared';
import { newProductFromInput, applyProductInput } from '../lib/product-factory.js';
import type {
  CatalogMeta,
  ListOptions,
  ProductPage,
  ProductRepository as IProductRepository,
  ReserveStockResult,
  StockAdjustment,
} from './interfaces.js';
import { pageProducts } from './product-page.js';

export type { CatalogMeta, ListOptions };

/**
 * In-memory product catalog. Used when DATABASE_URL is not configured.
 */
export class ProductRepository implements IProductRepository {
  private readonly products: Product[];

  constructor(seed: Product[] = PRODUCTS) {
    // Deep-ish clone so stock mutations in tests / checkout never leak into PRODUCTS.
    this.products = seed.map((product) => ({
      ...product,
      images: [...product.images],
      tags: [...product.tags],
    }));
  }

  async listPage(options: ListOptions = {}): Promise<ProductPage> {
    return pageProducts(this.products, options);
  }

  async list(options: ListOptions = {}): Promise<Product[]> {
    const { products } = await this.listPage(options);
    return products;
  }

  async getByIdOrSlug(idOrSlug: string): Promise<Product | undefined> {
    return this.products.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
  }

  async getByZettleVariantUuid(variantUuid: string): Promise<Product | undefined> {
    return this.products.find((p) => p.zettleVariantUuid === variantUuid);
  }

  async getBySku(sku: string): Promise<Product | undefined> {
    return this.products.find((p) => p.sku === sku);
  }

  async catalogStats() {
    return computeCatalogStats(this.products);
  }

  async meta(): Promise<CatalogMeta> {
    const inStock = this.products.filter((p) => p.stock > 0 && !p.storeOnly && !p.inactive);
    const categories = PRODUCT_CATEGORIES.map((value) => ({
      value,
      count: inStock.filter((p) => p.category === value).length,
    })).filter((c) => c.count > 0);

    const prices = inStock.map((p) => p.price);
    const artists = [
      ...new Set(
        inStock
          .filter((p) => p.category === 'single-card' && p.artist?.trim())
          .map((p) => p.artist!.trim()),
      ),
    ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    return {
      categories,
      series: PRODUCT_SERIES,
      sets: PRODUCT_SETS,
      artists,
      priceRange: {
        min: prices.length ? Math.min(...prices) : 0,
        max: prices.length ? Math.max(...prices) : 0,
      },
    };
  }

  async create(input: CreateProductInput): Promise<Product> {
    const product = newProductFromInput(input);
    this.products.push(product);
    return product;
  }

  async update(id: string, input: CreateProductInput): Promise<Product | undefined> {
    const index = this.products.findIndex((p) => p.id === id);
    if (index === -1) return undefined;
    const updated = applyProductInput(this.products[index]!, input);
    this.products[index] = updated;
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const index = this.products.findIndex((p) => p.id === id);
    if (index === -1) return false;
    this.products.splice(index, 1);
    return true;
  }

  async setRatingStats(
    productId: string,
    stats: { rating: number; reviewCount: number },
  ): Promise<Product | undefined> {
    const product = this.products.find((p) => p.id === productId);
    if (!product) return undefined;
    product.rating = stats.rating;
    product.reviewCount = stats.reviewCount;
    return product;
  }

  async setStock(productId: string, stock: number): Promise<Product | undefined> {
    const product = this.products.find((p) => p.id === productId);
    if (!product) return undefined;
    product.stock = Math.max(0, Math.floor(stock));
    return product;
  }

  async setPrice(productId: string, priceOre: number): Promise<Product | undefined> {
    const product = this.products.find((p) => p.id === productId);
    if (!product) return undefined;
    const next = Math.floor(priceOre);
    if (!Number.isFinite(next) || next <= 0) return product;
    product.price = next;
    return product;
  }

  async reserveStock(lines: StockAdjustment[]): Promise<ReserveStockResult> {
    for (const line of lines) {
      const product = this.products.find((p) => p.id === line.productId);
      if (!product || product.stock < line.quantity) {
        return { ok: false, productId: line.productId };
      }
    }
    for (const line of lines) {
      const product = this.products.find((p) => p.id === line.productId)!;
      product.stock -= line.quantity;
    }
    return { ok: true };
  }

  async releaseStock(lines: StockAdjustment[]): Promise<void> {
    for (const line of lines) {
      const product = this.products.find((p) => p.id === line.productId);
      if (product) product.stock += line.quantity;
    }
  }
}
