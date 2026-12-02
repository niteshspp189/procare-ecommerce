export interface TempSeoDraft {
  /** Proposed replacement for product.subtitle (only set when updating/fixing empty subtitle) */
  subtitle?: string
  /** Proposed replacement for product.description */
  description: string
  /** Short note describing what changed for reviewers */
  reviewSummary: string
}

/**
 * Temporary SEO description & subtitle drafts for live preview at /products/<handle>/temp.
 * Remove this file and the /temp route once Vikash and the team finalize updates in RDS.
 */
export const TEMP_SEO_DRAFTS: Record<string, TempSeoDraft> = {
  "pro-gold-sneaker-wipes-pack-of-30": {
    subtitle: "Pack of 30 Wipes",
    description:
      "Keep your footwear fresh anywhere with PRO GOLD Sneaker Wipes Pack of 30, designed as convenient sneaker wipes for quick cleaning. Each dual-textured, pre-moistened wipe features a textured side to lift everyday dirt, dust, and surface marks and a smooth side for a fast, clean finish without excess moisture. Ideal for sneakers, sports shoes, canvas, mesh, and smooth leather at work, gym, or while travelling.",
    reviewSummary:
      "Added subtitle 'Pack of 30 Wipes' and expanded description for 'sneaker wipes for quick cleaning'.",
  },
  "pro-gold-clean-power-cleaning-shampoo": {
    description:
      "Refresh your footwear with PRO GOLD Power Cleaning Shampoo, an effective white shoe cleaner and multi-surface sneaker cleaning shampoo. Its quick-clean, quick-dry foaming formula penetrates deep to lift dirt, stubborn stains, and everyday grime without fading colors or harming material texture. Safe for white shoes, colored sneakers, leather, canvas, mesh, and synthetics. Always spot-test on delicate surfaces before full application.",
    reviewSummary:
      "Expanded description to target 'white shoe cleaner' while preserving multi-surface & color-safe facts.",
  },
  "pro-gloss-brush": {
    subtitle: "Gloss Brush for Polishing",
    description:
      "Keep leather and synthetic footwear spotless with the PRO Gloss Brush, a contoured beech-wood shoe cleaner brush and buffing brush built for everyday polishing. Its dense, high-quality bristles gently sweep away loose dust and surface dirt before polishing, then buff shoe cream or polish into a rich, smooth shine without scratching. Ideal for leather shoes, boots, bags, and accessories.",
    reviewSummary:
      "Added subtitle 'Gloss Brush for Polishing' and expanded description to blend 'shoe cleaner brush' with polishing/buffing.",
  },
  "pro-gold-color-shoe-cream-with-applicator": {
    description:
      "Restore color and shine with PRO GOLD Shoe Cream with Applicator, a nourishing leather shoes cream and leather polish for shoes enriched with Carnauba Wax and Beeswax. Designed for anyone seeking the best leather shoe polish for daily care, its built-in sponge applicator spreads cream evenly with zero mess while conditioning leather to prevent dryness and cracking. Available in Black, Light Brown, and Neutral — ideal as the best shoe polish for leather shoes, boots, and bags.",
    reviewSummary:
      "Merged all 4 keyword drafts ('leather polish for shoes', 'best leather shoe polish', 'leather shoes cream', 'best shoe polish for leather shoes') into 1 paragraph.",
  },
  "pro-gold-color-shoe-cream": {
    description:
      "Revive faded footwear with PRO GOLD Color Restoring Shoe Cream, enriched with Carnauba Wax and Beeswax to restore rich color, nourish leather, and protect against dryness and cracking. Available in 10 versatile shades — including White (ideal as a white shoe cleaning cream), Black, Browns, Tan, Cognac, Mahogany, Blue, and Neutral — this water-based formula delivers a smooth, non-greasy finish on leather shoes, boots, and accessories. Spot-test on a discreet area before use.",
    reviewSummary:
      "Reframed 'white shoe cleaning cream' to cover all 10 available color variants without confusing non-white shade buyers.",
  },
  "pro-gold-foam-cleaner": {
    description:
      "Instant foaming cleaner specially formulated for delicate suede and nubuck. This suede and nubuck foam cleaner penetrates deep to loosen surface dirt and everyday marks without soaking the material or altering its original color. Gently work the foam in with a soft brush, wipe excess foam with a clean damp cloth, allow to dry naturally, and brush lightly to restore the natural nap texture.",
    reviewSummary:
      "Expanded existing description with 'suede and nubuck foam cleaner' keyword and non-soaking usage clarity.",
  },
}
