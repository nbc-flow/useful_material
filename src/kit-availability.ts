import type { Article, Kit, Location } from './types'

export const formatQuantity = (value: number) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 6 }).format(value)

// Match the existing server's precision and availability calculation.
function capacity(stock: number, required: number) {
  return required > 0 && Number.isFinite(required)
    ? Math.max(0, Math.floor((stock + 1e-9) / required))
    : 0
}

export function kitAvailability(kit: Kit, articles: Article[], locations: Location[]) {
  const byId = new Map(articles.map(a => [a.id, a]))
  function details(locationId?: string) {
    const rows = kit.components.map(c => {
      const article = byId.get(c.articleId)
      const usable = !!article && !article.archived && !article.needsReconciliation
      const available = usable ? (locationId === undefined ? article.stock : article.stocks[locationId] ?? 0) : 0
      const stock = Number.isFinite(available) ? Math.max(0, available) : 0
      return {
        articleId: c.articleId,
        name: article ? [article.name, article.variant].filter(Boolean).join(' — ') : 'Référence introuvable',
        unit: article?.unit ?? '',
        required: c.quantity,
        stock,
        missing: Math.max(0, Math.round((c.quantity - stock) * 1e6) / 1e6),
        capacity: capacity(stock, c.quantity),
        unavailable: !usable
      }
    })
    const count = rows.length ? Math.min(...rows.map(r => r.capacity)) : 0
    return { count, rows: rows.map(r => ({ ...r, limiting: r.capacity === count })) }
  }
  return {
    global: details(),
    locations: locations.map(l => ({ id: l.id, name: l.name, ...details(l.id) }))
  }
}

export function kitCountLabel(count: number) {
  return count === 0 ? 'Aucun kit réalisable' : `${formatQuantity(count)} kit${count === 1 ? ' réalisable' : 's réalisables'}`
}
