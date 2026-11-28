import { Link } from 'react-router-dom'
import type { Harvest } from '../features/types'

export function ProductCard({ harvest }: { harvest: Harvest }) {
  return (
    <article className="product-card">
      <Link className="product-image-link" to={`/products/${harvest.id}`} aria-label={`View ${harvest.name}`}>
        <img className="product-image" src={harvest.imageUrl} alt={harvest.name} />
        <span className="image-tag">{harvest.category}</span>
      </Link>
      <div className="product-card-body">
        <div className="product-title-row">
          <h3><Link to={`/products/${harvest.id}`}>{harvest.name}</Link></h3>
          <span className="product-price">${harvest.price}<small> / {harvest.unit}</small></span>
        </div>
        <p className="product-location">{harvest.location}</p>
        <p className="product-description">{harvest.description}</p>
        <Link className="text-link" to={`/farmers/${harvest.farmerId}`}>Meet the farmer <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  )
}
