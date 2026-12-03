import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/types/product";
import { RemoteImage } from "@/components/ui/remote-image";
import { CARD_SIZES } from "@/lib/images";

export function ProductCard({ product }: { product: Product }) {
  // Las guías por ciudad tienen portada cuadrada (mockup del libro).
  const square = !!product.city;
  return (
    <Link
      href={`/tienda/${product.slug}`}
      className="group block rounded-2xl border border-black/5 overflow-hidden hover:shadow-lg transition-shadow"
    >
      <div className={`relative ${square ? "aspect-square" : "aspect-video"} bg-tatakoa-sand/10 flex items-center justify-center text-tatakoa-sand/40 text-sm`}>
        {product.cover_image ? (
          <RemoteImage
            src={product.cover_image}
            alt={product.name}
            sizes={CARD_SIZES}
            className="object-cover"
          />
        ) : (
          product.file_format ?? "Sin imagen"
        )}
      </div>
      <div className="p-5">
        <h2 className="text-lg font-semibold group-hover:text-tatakoa-terracotta transition-colors">
          {product.name}
        </h2>
        <p className="text-sm text-tatakoa-charcoal/60 mt-2 line-clamp-2">
          {product.description}
        </p>
        <p className="text-tatakoa-terracotta font-semibold mt-3">
          {product.price_cents === 0 ? "Gratis" : formatPrice(product.price_cents, product.currency)}
        </p>
      </div>
    </Link>
  );
}