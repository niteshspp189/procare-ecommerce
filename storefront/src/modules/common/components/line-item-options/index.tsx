import { HttpTypes } from "@medusajs/types"

type LineItemOptionsProps = {
  variant: HttpTypes.StoreProductVariant | undefined
  "data-testid"?: string
  "data-value"?: HttpTypes.StoreProductVariant
}

import { isDummyValue } from "@lib/util/product"

const LineItemOptions = ({
  variant,
  "data-testid": dataTestid,
  "data-value": dataValue,
}: LineItemOptionsProps) => {
  if (isDummyValue(variant?.title)) {
    return null
  }

  return (
    <p
      data-testid={dataTestid}
      data-value={dataValue ? JSON.stringify(dataValue) : undefined}
      className="inline-block txt-medium text-ui-fg-subtle w-full overflow-hidden text-ellipsis"
    >
      Variant: {variant?.title}
    </p>
  )
}

export default LineItemOptions
