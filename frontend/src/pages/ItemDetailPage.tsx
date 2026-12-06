import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, getToken, getUser, photoUrl, type Item } from '../api'

function ItemDetailPage() {
  const { id } = useParams<{ id: string }>()

  const [item, setItem] = useState<Item | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [claimMode, setClaimMode] = useState(false)
  const [description, setDescription] = useState('')
  const [claimMessage, setClaimMessage] = useState<string | null>(null)

  // Load item details from the backend
  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }

    setLoading(true)

    api<{ item: Item }>(`/items/${id}`)
      .then((res) => {
        setItem(res.item)
        setError(null)
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load item details.'
        )
      })
      .finally(() => setLoading(false))
  }, [id])

  // Submit a claim
  const submitClaim = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!id || !item) {
      return
    }

    // Prevent claims on items that are no longer eligible
    const isClaimable =
      item.status === 'Found' &&
      (item.lifecycle === 'Active' ||
        item.lifecycle === 'Claim Requested')

    if (!isClaimable) {
      setClaimMessage(
        'This item is no longer accepting claims.'
      )
      setClaimMode(false)
      return
    }

    try {
      await api(`/items/${id}/claims`, {
        method: 'POST',
        body: JSON.stringify({ description }),
      })

      setClaimMessage(
        'Claim submitted successfully. An administrator will review it.'
      )

      setClaimMode(false)
      setDescription('')

      // Refresh item details after a successful claim
      const res = await api<{ item: Item }>(`/items/${id}`)
      setItem(res.item)

    } catch (err) {
      setClaimMessage(
        err instanceof Error
          ? err.message
          : 'Unable to submit claim. Please try again.'
      )
    }
  }

  // Loading state
  if (loading) {
    return (
      <main className="item-detail-page">
        <p>Loading...</p>
      </main>
    )
  }

  // Item not found
  if (error || !item) {
    return (
      <main className="item-detail-page">
        <div className="item-detail-card">
          <h1>Item Not Found</h1>

          <p>
            The item you're looking for could not be loaded.
          </p>

          <Link
            to="/search"
            className="back-button"
          >
            Back to Search
          </Link>
        </div>
      </main>
    )
  }

  // Determine whether the item can be claimed
  const claimable =
    item.status === 'Found' &&
    (item.lifecycle === 'Active' ||
      item.lifecycle === 'Claim Requested')

  const isOwner = !!item.userId && item.userId === getUser()?.id

  return (
    <main className="item-detail-page">
      <div className="item-detail-card">

        {/* Item header */}
        <div className="item-detail-header">
          <div>
            <h1>{item.name}</h1>

            <p className="item-subtitle">
              Lost & Found Item
            </p>
          </div>

          <span
            className={`status ${item.status.toLowerCase()}`}
          >
            {item.status}
          </span>
        </div>

        {item.photoUrl && (
          <div className="item-photo">
            <img src={photoUrl(item.photoUrl)!} alt={item.name} />
          </div>
        )}

        {/* Item information */}
        <div className="item-detail-info">
          <div className="detail-row">
            <strong>Category</strong>
            <span>{item.category}</span>
          </div>

          <div className="detail-row">
            <strong>Location</strong>
            <span>{item.location}</span>
          </div>

          <div className="detail-row">
            <strong>Date Reported</strong>
            <span>{item.date}</span>
          </div>
        </div>

        {/* Item description */}
        <div className="item-description">
          <h2>Description</h2>
          <p>
            {item.description || 'No description provided.'}
          </p>
        </div>

        {/* Claim feedback */}
        {claimMessage && (
          <p className="claim-message" role="status">
            {claimMessage}
          </p>
        )}

        {/* Display message when claims are unavailable */}
        {item.status === 'Found' && !claimable && (
          <p className="claim-message" role="status">
            This item is no longer accepting claims.
          </p>
        )}

        {/* Claim form */}
        {claimMode && claimable ? (
          <form
            onSubmit={submitClaim}
            className="claim-form"
          >
            <label htmlFor="claim-desc">
              Describe identifying details (proof of ownership)
            </label>

            <textarea
              id="claim-desc"
              rows={5}
              minLength={10}
              required
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
            />

            <div className="item-detail-actions">
              <button
                type="submit"
                className="claim-button"
              >
                Submit Claim
              </button>

              <button
                type="button"
                className="back-button"
                onClick={() => setClaimMode(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="item-detail-actions">

            {/* Logged-in users can claim eligible items */}
            {claimable && getToken() && !isOwner && (
              <button
                type="button"
                className="claim-button"
                onClick={() => {
                  setClaimMessage(null)
                  setClaimMode(true)
                }}
              >
                Claim This Item
              </button>
            )}

            {/* Owner can't claim own items */}
            {isOwner && claimable && (
              <p className="claim-message" role="status">
                This is your own report — you can't claim it.
              </p>
            )}

            {/* Visitors must log in first */}
            {claimable && !getToken() && (
              <Link
                to="/login"
                className="claim-button"
              >
                Log in to Claim
              </Link>
            )}

            <Link
              to="/search"
              className="back-button"
            >
              Back to Search
            </Link>

          </div>
        )}

      </div>
    </main>
  )
}

export default ItemDetailPage