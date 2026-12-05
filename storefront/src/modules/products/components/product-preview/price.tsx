import clsx from "clsx"
import { VariantPrice } from "types/global"

export default function PreviewPrice({ price }: { price: VariantPrice }) {
  if (!price) {
    return null
  }

  return (
    <>
      {price.price_type === "sale" && (
        <p
          className="line-through text-slate-400 text-sm font-medium"
          data-testid="original-price"
        >
          {price.original_price}
        </p>
      )}
      <p
        className={clsx("font-bold text-lg text-[#00bda5]", {
          "text-[#00bda5]": price.price_type === "sale",
        })}
        data-testid="price"
      >
        {price.calculated_price}
      </p>
    </>
  )
}
