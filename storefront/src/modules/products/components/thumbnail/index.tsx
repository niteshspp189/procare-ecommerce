import clsx from "clsx"
import Image from "next/image"
import React from "react"

import PlaceholderImage from "@modules/common/icons/placeholder-image"

type ThumbnailProps = {
  thumbnail?: string | null
  // TODO: Fix image typings
  images?: any[] | null
  size?: "small" | "medium" | "large" | "full" | "square"
  isFeatured?: boolean
  className?: string
  "data-testid"?: string
}

const Thumbnail: React.FC<ThumbnailProps> = ({
  thumbnail,
  images,
  size = "small",
  isFeatured,
  className,
  "data-testid": dataTestid,
}) => {
  const uploadedImage = images?.find((img: any) => img?.url && (img.url.startsWith("http") || img.url.includes("/static/")))?.url
  const initialImage = thumbnail || uploadedImage || images?.[0]?.url

  return (
    <div
      className={clsx(
        "relative w-full h-full overflow-hidden rounded-large bg-ui-bg-subtle shadow-elevation-card-rest transition-shadow ease-in-out duration-150",
        className,
        {
          "w-[180px]": size === "small",
          "w-[290px]": size === "medium",
          "w-[440px]": size === "large",
          "w-full": size === "full",
        }
      )}
      data-testid={dataTestid}
    >
      <ImageOrPlaceholder image={initialImage} size={size} className={className} />
    </div>
  )
}

const ImageOrPlaceholder = ({
  image,
  size,
  className,
}: Pick<ThumbnailProps, "size" | "className"> & { image?: string }) => {
  const isLocalImage = image?.includes("/static") || image?.includes("/images") || image?.includes("localhost:9000")
  const objectFitClass = className?.includes("object-cover") || size === "full" ? "object-cover" : "object-contain"

  return image ? (
    <Image
      src={encodeURI(image)}
      alt="Thumbnail"
      className={`absolute inset-0 ${objectFitClass} object-center`}
      draggable={false}
      quality={50}
      sizes="(max-width: 576px) 280px, (max-width: 768px) 360px, (max-width: 992px) 480px, 800px"
      fill
      unoptimized={true}
      loading="lazy"
    />
  ) : (
    <div className="w-full h-full absolute inset-0 flex items-center justify-center bg-white">
      <Image
        src="/images/polish.jpeg"
        alt="No picture"
        className={`absolute inset-0 ${objectFitClass} object-center`}
        draggable={false}
        quality={50}
        sizes="(max-width: 576px) 280px, (max-width: 768px) 360px, (max-width: 992px) 480px, 800px"
        fill
        unoptimized={true}
        loading="lazy"
      />
    </div>
  )
}

export default Thumbnail
