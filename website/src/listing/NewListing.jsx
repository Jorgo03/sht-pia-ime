import { useState, useRef, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap, ZoomControl } from 'react-leaflet'
// The map's own stylesheet. Without it the tiles fall into one small block
// and the zoom buttons vanish; it only worked after visiting a page whose
// map happened to load it first (bug-fix pass 2026-12-03, item 3).
import 'leaflet/dist/leaflet.css'
import { ArrowLeft, ArrowRight, Bath, BedDouble, Check, Film, Image as ImageIcon, MapPin, Move, Ruler, Upload, X } from 'lucide-react'
import { useAuth } from '../auth/legacyAuth'
import { supabase } from '../lib/supabase'
import { isEnabled } from '@/src/lib/flags.js'
import { getMarkerIcon } from './MapMarker'
import GooglePinMap from './GooglePinMap'
import { GOOGLE_MAPS_KEY } from '../lib/features'
import { RoadField } from './RoadField'
import { TranslationBar } from './TranslationBar'
import { useListingTranslation } from '@/src/features/listings/hooks/useListingTranslation'
import { translatePropertyContent } from './translate'
import { geocodeCity } from '@/src/lib/roadSearch.js'
import { formToColumns, propertyToForm, removedMediaPaths } from '@/src/features/listings/lib/listingForm.js'
import { zonesFor } from '@/src/features/properties/lib/searchFilters.js'
import LOCATIONS from '@/src/features/properties/data/locations.js'
import { checkPin, cityLabel, findCity } from '@/src/features/properties/lib/places.js'
import { FORM_LIMITS, isValidEmail } from '@/src/lib/formLimits.js'
import { isValidPhone } from '@/src/features/auth/lib/profileForm.js'
import { uploadPath } from '@/src/lib/uploadNames.js'
import './map.css'
import './new-listing.css'
import Select from '../components/Select'
import { formatPrice } from '@/src/lib/format.js'
import { titleWarnings } from '@/src/features/properties/lib/listingChecks.js'

const TIRANA_CENTER = [41.3275, 19.8187]

// Bridges Leaflet's imperative click events into the pin state.
/** Measures the map again once its step is on screen, so the tiles fill the box. */
function MapSizeFix() {
  const map = useMap()
  useEffect(() => {
    const id = requestAnimationFrame(() => map.invalidateSize())
    return () => cancelAnimationFrame(id)
  }, [map])
  return null
}

function MapClickPicker({ onPick }) {
  useMapEvents({
    click(e) { onPick(e.latlng) },
  })
  return null
}

/** Roughly a few blocks across — close enough to pick out a building, wide
 *  enough that a road's midpoint still shows the street it belongs to. */
const STREET_ZOOM = 17

/**
 * Flies the camera to a chosen road or city centre.
 *
 * Deliberately does not touch the marker. Framing the map and claiming the
 * property's position are different things: a road's coordinate is the
 * midpoint of a line that can run for a kilometre, and a city centre is not a
 * building at all. If this dropped a pin, an agent who never touched the map
 * would publish that approximation as their address.
 *
 * Keyed on the coordinates rather than on object identity, so a parent
 * re-render that rebuilds an equal object does not yank the camera back while
 * the agent is panning to fine-tune the marker.
 */
// Visitors who asked for less motion get jumps instead of animated travel.
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function MapFocus({ focus }) {
  const map = useMap()
  const lat = focus?.latitude
  const lng = focus?.longitude

  useEffect(() => {
    if (lat == null || lng == null) return
    if (reducedMotion()) map.setView([lat, lng], STREET_ZOOM)
    else map.flyTo([lat, lng], STREET_ZOOM, { duration: 0.65 })
  }, [map, lat, lng])

  return null
}

function compressImage(file, maxWidth = 1600, quality = 0.8) {
  return new Promise((resolve) => {
    // PNG and GIF stay as they are: a JPEG would lose transparency (drawn on
    // black) and animation.
    if (!file.type.startsWith('image/') || file.type === 'image/png' || file.type === 'image/gif') { resolve(file); return }
    const img = new Image()
    const src = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(src)
      if (img.width <= maxWidth) { resolve(file); return }
      const canvas = document.createElement('canvas')
      const ratio = maxWidth / img.width
      canvas.width = maxWidth
      canvas.height = Math.round(img.height * ratio)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((blob) => {
        resolve(blob ? new File([blob], file.name, { type: 'image/jpeg' }) : file)
      }, 'image/jpeg', quality)
    }
    img.onerror = () => { URL.revokeObjectURL(src); resolve(file) }
    img.src = src
  })
}

const STEPS =['basics', 'location', 'details', 'media', 'publish']
const PROPERTY_TYPES = ['apartment', 'villa', 'house', 'land', 'commercial', 'office', 'garage']
// daily_rent removed from creation (owner decision 2026-07-14); display
// helpers in lib/format keep supporting it in case legacy rows ever exist.
const LISTING_TYPES = ['sale', 'rent']
// Every city both apps offer (data/locations.js, the locations audit), not a
// hand-kept list: this one had 13 of them while the phone app had 31.
const CITIES = LOCATIONS.map((l) => l.city)
// 'heating' is no longer offered; existing listings with it still display it.
const FEATURES_LIST = ['balcony', 'parking', 'elevator', 'garden', 'pool', 'furnished', 'airConditioning', 'security', 'storage']

// properties.sqft/beds/floor/total_floors/year_built are Postgres `integer`
// (±2.14B). Without a client-side bound, a fat-fingered value sails through
// every step and only fails at final insert with a raw DB error — these caps
// stop that well before the request ever leaves the browser.
const MAX_PRICE = 999_999_999
const MAX_SQFT = 100_000
const MAX_BEDS = 50
const MAX_BATHS = 50
const MIN_FLOOR = -10
const MAX_FLOOR = 200
const MIN_YEAR = 1800
const MAX_YEAR = new Date().getFullYear() + 2
// One photo, not three. A listing with a single good photo is worth
// publishing; the earlier floor turned agents away at the media step, and a
// listing that never gets posted helps nobody. Named rather than inlined
// because the number also appears in the error message, and the two drifting
// apart is how a form ends up demanding three while saying it needs one.
// lib/upload.ts holds the Expo twin — keep them in step.
const MIN_IMAGES = 1
const MAX_IMAGES = 20

// Storage-side validation: the file picker's accept="image/*" is only a
// hint — anything can be dropped in. Enforce type + size before upload.
// The storage bucket's own list (lib/uploadNames.js); AVIF was offered here but refused by the bucket.
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_IMAGE_MB = 10

// Video: MP4/MOV only, capped at Supabase's default per-object limit.
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime']
const MAX_VIDEO_MB = 50

function outOfRange(raw, min, max) {
  if (raw === '' || raw == null) return false
  const n = Number(raw)
  return Number.isNaN(n) || n < min || n > max
}

function friendlySubmitError(err, t) {
  if (err?.code === '22003' || /out of range/i.test(err?.message || '')) {
    return t('errors.valueOutOfRange')
  }
  return t('errors.submitFailed')
}

const INITIAL_FORM = {
  listing_type: 'sale',
  property_type: 'apartment',
  title_i18n: { sq: '' },
  description_i18n: { sq: '' },
  // Per-language provenance — see properties.translation_meta.
  translation_meta: {},
  city: 'Tiranë',
  zone: '',
  address: '',
  latitude: null,
  longitude: null,
  price: '',
  currency: 'EUR',
  sqft: '',
  beds: '',
  baths: '',
  floor: '',
  total_floors: '',
  year_built: '',
  features: [],
  contact_phone: '',
  whatsapp_enabled: true,
  contact_email: '',
  status: 'active',
}

// Draft persistence: the wizard survives navigation/refresh via
// localStorage. Selected photos are File objects and can't be serialized —
// they're the one thing a returning user re-adds.
// One draft per account (`fho_listing_draft:<user id>`): on a shared computer
// the next person must never open the previous agent's listing and contact
// details. The bare key is the old one-per-browser draft, deleted on sight.
const DRAFT_KEY = 'fho_listing_draft'
const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000
const draftKeyFor = (userId) => `${DRAFT_KEY}:${userId}`
// Photos are never kept in a draft, so a restored one reopens here at the
// latest: one left on Publish could otherwise go live with no photos.
const MEDIA_STEP = 3

// Nothing typed or chosen yet: not worth saving, or restoring, as a draft.
const isPristine = (form, step = 0) => step === 0 && JSON.stringify({ ...INITIAL_FORM, ...form }) === JSON.stringify(INITIAL_FORM)

function loadDraft(userId) {
  try {
    localStorage.removeItem(DRAFT_KEY)
    if (!userId) return null
    const raw = localStorage.getItem(draftKeyFor(userId))
    if (!raw) return null
    const draft = JSON.parse(raw)
    if (!draft?.form || Date.now() - (draft.savedAt || 0) > DRAFT_TTL_MS || isPristine(draft.form, draft.step)) return null
    return draft
  } catch {
    return null
  }
}

/** The listing to edit, if this user may edit it. */
async function fetchEditableListing(id, userId) {
  const { data, error } = await supabase.from('properties').select('*').eq('id', id).maybeSingle()
  if (error) return { state: 'error' }
  // RLS already hides other people's drafts; this also covers active listings
  // someone else owns, which everyone can read but only the owner may edit.
  if (!data || (data.owner_id !== userId && data.agent_id !== userId)) return { state: 'forbidden' }
  return { state: 'ready', row: data }
}

export default function NewListing() {
  const { t } = useTranslation()
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  // Media the listing had when it was opened for editing; anything missing
  // after a successful save is deleted from storage.
  const originalMedia = useRef([])
  const videoInputRef = useRef(null)

  // /my-listings/:id/edit opens the same wizard on a saved listing.
  const { id: editId } = useParams()
  const isEdit = Boolean(editId)
  // 'loading' | 'ready' | 'error' | 'forbidden' while editing; always 'ready' when creating.
  const [editState, setEditState] = useState(isEdit ? 'loading' : 'ready')

  // Editing never reads or overwrites the new-listing draft.
  const [draft] = useState(() => (isEdit ? null : loadDraft(user?.id)))
  const [step, setStep] = useState(Math.min(draft?.step ?? 0, MEDIA_STEP))
  // A new step starts at its top, not wherever the last one was scrolled to.
  const topRef = useRef(null)
  const firstStep = useRef(true)
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false
      return
    }
    const top = topRef.current
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [step])
  const [submitting, setSubmitting] = useState(false)
  // Closing the tab mid-save would leave the uploads half done: ask first.
  useEffect(() => {
    if (!submitting) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [submitting])
  const [errors, setErrors] = useState({})
  const [draftRestored, setDraftRestored] = useState(Boolean(draft))

  const [form, setForm] = useState(draft?.form ? { ...INITIAL_FORM, ...draft.form } : INITIAL_FORM)
  // The title against the deal and the city, as typed (never stored listings).
  const warns = titleWarnings({ title: form.title_i18n.sq, listingType: form.listing_type, city: form.city })

  // Where the map should look: the selected road, or the city centre. Not
  // persisted with the draft — it is a camera position, not listing data, and
  // a restored draft should show the pin it saved rather than fly somewhere.
  const [mapFocus, setMapFocus] = useState(null)
  const cityLookup = useRef('')

  // Owns the language selection for BOTH text fields, plus the per-language
  // cache, staleness against the Albanian source, protection for hand-edited
  // translations, and discarding superseded responses. Shared verbatim with
  // the Expo wizard (app/listing/new.tsx).
  const translation = useListingTranslation({
    form,
    setForm,
    translate: translatePropertyContent,
    // Flag off => the tabs still switch and stay editable, they just never
    // call out. Manual multi-language entry, exactly as before Feature E.
    enabled: isEnabled('autoTranslate'),
  })

  const [images, setImages] = useState([])
  // Native video upload (replaces the old YouTube-URL text field). Like the
  // photos, a File can't be draft-persisted — re-added after a restore.
  const [video, setVideo] = useState(null)

  // Persist progress on every change; cleared on successful submit/discard.
  // An untouched form is not a draft: saving one showed "draft restored" over
  // blank fields on every later visit, even after "start fresh".
  const draftOwner = user?.id
  useEffect(() => {
    if (isEdit || !draftOwner) return
    try {
      if (isPristine(form, step)) localStorage.removeItem(draftKeyFor(draftOwner))
      else localStorage.setItem(draftKeyFor(draftOwner), JSON.stringify({ form, step, savedAt: Date.now() }))
    } catch { /* storage full/blocked — wizard still works, just unsaved */ }
  }, [form, step, isEdit, draftOwner])

  // Load the listing being edited. Photos and video already uploaded join the
  // same lists as new ones, flagged `existing`, so ordering, the cover photo
  // and removal behave exactly as when creating.
  const applyLoaded = (result) => {
    if (result.state !== 'ready') { setEditState(result.state); return }
    const { row } = result
    setForm({ ...INITIAL_FORM, ...propertyToForm(row), status: row.status })
    setImages((row.image_urls ?? []).map(url => ({ url, preview: url, existing: true })))
    setVideo(row.video_url ? { url: row.video_url, existing: true } : null)
    originalMedia.current = [...(row.image_urls ?? []), row.video_url].filter(Boolean)
    setEditState('ready')
  }
  const userId = user?.id
  useEffect(() => {
    if (!editId || !userId) return
    let cancelled = false
    fetchEditableListing(editId, userId).then(result => { if (!cancelled) applyLoaded(result) })
    return () => { cancelled = true }
  }, [editId, userId])
  const retryLoad = () => {
    setEditState('loading')
    fetchEditableListing(editId, userId).then(applyLoaded)
  }

  const discardDraft = () => {
    try { if (user) localStorage.removeItem(draftKeyFor(user.id)) } catch { /* ignore */ }
    setForm(INITIAL_FORM)
    setStep(0)
    setImages(prev => {
      for (const img of prev) if (!img.existing) URL.revokeObjectURL(img.preview)
      return []
    })
    setVideo(null)
    setMapFocus(null)
    translation.selectLanguage('sq')
    setErrors({})
    setDraftRestored(false)
  }

  const update = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }))
    // Moving the pin answers a pin error.
    setErrors(prev => ({ ...prev, [key]: undefined, ...(key === 'latitude' || key === 'longitude' ? { pin: undefined } : {}) }))
  }

  /**
   * A new city invalidates everything downstream of it.
   *
   * Keeping the old road would leave a street that does not exist here, and
   * keeping the pin would publish a property in the previous city — the kind
   * of stale coordinate nobody notices until it is on a map.
   */
  const selectCity = (city) => {
    if (city === form.city) return
    setForm(prev => ({ ...prev, city, zone: '', address: '', latitude: null, longitude: null }))
    setErrors(prev => ({ ...prev, city: undefined }))
    setMapFocus(null)
    // Move the map to the new city so the next pin starts somewhere plausible
    // rather than wherever it was left. A late answer for a city changed
    // since (or after a road was picked) must not pull the map back there.
    cityLookup.current = city
    geocodeCity({ city }).then(centre => { if (centre && cityLookup.current === city) setMapFocus(centre) })
  }

  const toggleFeature = (feat) => {
    setForm(prev => ({
      ...prev,
      features: prev.features.includes(feat)
        ? prev.features.filter(f => f !== feat)
        : [...prev.features, feat],
    }))
  }

  const handleImages = async (e) => {
    const files = Array.from(e.target.files)
    e.target.value = ''
    const total = images.length + files.length
    if (total > MAX_IMAGES) {
      setErrors(prev => ({ ...prev, images: t('listing.tooManyImages', { max: MAX_IMAGES }) }))
      return
    }
    if (files.some(f => !ALLOWED_IMAGE_TYPES.includes(f.type))) {
      setErrors(prev => ({ ...prev, images: t('errors.imageInvalidType') }))
      return
    }
    if (files.some(f => f.size > MAX_IMAGE_MB * 1024 * 1024)) {
      setErrors(prev => ({ ...prev, images: t('errors.imageTooLarge', { max: MAX_IMAGE_MB }) }))
      return
    }
    setErrors(prev => ({ ...prev, images: undefined }))
    const compressed = await Promise.all(files.map(f => compressImage(f)))
    const newImgs = compressed.map(f => ({ file: f, preview: URL.createObjectURL(f) }))
    setImages(prev => [...prev, ...newImgs])
  }

  const removeImage = (idx) => {
    setImages(prev => {
      if (!prev[idx].existing) URL.revokeObjectURL(prev[idx].preview)
      return prev.filter((_, i) => i !== idx)
    })
  }

  // One video max; accepts from either the picker or a drag-drop. The
  // accept= attribute is only a picker hint, so type/size are enforced here.
  const handleVideo = (file) => {
    if (!file) return
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setErrors(prev => ({ ...prev, video: t('errors.videoInvalidType') }))
      return
    }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setErrors(prev => ({ ...prev, video: t('errors.videoTooLarge', { max: MAX_VIDEO_MB }) }))
      return
    }
    setErrors(prev => ({ ...prev, video: undefined }))
    setVideo(prev => {
      if (prev) URL.revokeObjectURL(prev.preview)
      return { file, preview: URL.createObjectURL(file) }
    })
  }

  const removeVideo = () => {
    setVideo(prev => {
      if (prev) URL.revokeObjectURL(prev.preview)
      return null
    })
  }

  const errorsFor = (s) => {
    const errs = {}
    if (s === 0) {
      if (!form.title_i18n.sq?.trim()) errs.title = t('listing.required')
      if (!form.description_i18n.sq?.trim()) errs.description = t('listing.required')
    }
    if (s === 1) {
      if (!form.city) errs.city = t('listing.required')
      // A pin is required: buyers find homes on the map, and the address alone is optional.
      else if (form.latitude == null || form.longitude == null) errs.pin = t('listing.required')
      // The database refuses the same pins (supabase/migrations/20261114215248_locations.sql).
      else {
        const pin = checkPin(form.city, form.latitude, form.longitude)
        if (pin === 'outside-albania') errs.pin = t('listing.pinOutsideAlbania')
        else if (pin === 'outside-city') errs.pin = t('listing.pinOutsideCity', { city: findCity(form.city)?.bashki ?? form.city })
      }
    }
    if (s === 2) {
      if (!form.price || Number(form.price) <= 0) errs.price = t('listing.required')
      else if (Number(form.price) > MAX_PRICE) errs.price = t('listing.valueOutOfRange', { min: 0, max: MAX_PRICE.toLocaleString() })

      // At least 1 m² once rounded: the column holds whole square metres.
      if (!form.sqft || !(Number(form.sqft) >= 1)) errs.sqft = t('listing.required')
      else if (Number(form.sqft) > MAX_SQFT) errs.sqft = t('listing.valueOutOfRange', { min: 1, max: MAX_SQFT.toLocaleString() })

      if (outOfRange(form.beds, 0, MAX_BEDS)) errs.beds = t('listing.valueOutOfRange', { min: 0, max: MAX_BEDS })
      if (outOfRange(form.baths, 0, MAX_BATHS)) errs.baths = t('listing.valueOutOfRange', { min: 0, max: MAX_BATHS })
      if (outOfRange(form.floor, MIN_FLOOR, MAX_FLOOR)) errs.floor = t('listing.valueOutOfRange', { min: MIN_FLOOR, max: MAX_FLOOR })
      if (outOfRange(form.total_floors, 1, MAX_FLOOR)) errs.total_floors = t('listing.valueOutOfRange', { min: 1, max: MAX_FLOOR })
      if (outOfRange(form.year_built, MIN_YEAR, MAX_YEAR)) errs.year_built = t('listing.valueOutOfRange', { min: MIN_YEAR, max: MAX_YEAR })
    }
    if (s === 3) {
      if (images.length < MIN_IMAGES) errs.images = t('listing.minImages', { min: MIN_IMAGES })
    }
    if (s === 4) {
      // The same formats the database checks (properties_contact_*_format).
      if (!form.contact_phone?.trim()) errs.phone = t('listing.required')
      else if (!isValidPhone(form.contact_phone)) errs.phone = t('profile.edit.phoneInvalid')
      if (!isValidEmail(form.contact_email)) errs.email = t('errors.invalidEmail')
    }
    return errs
  }

  const validate = () => {
    const errs = errorsFor(step)
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  // Publishing checks every step, not only the one on screen, and opens the
  // first one that is incomplete.
  const validateAll = () => {
    for (let s = 0; s < STEPS.length; s++) {
      const errs = errorsFor(s)
      if (Object.keys(errs).length > 0) {
        setStep(s)
        setErrors(errs)
        return false
      }
    }
    setErrors({})
    return true
  }

  // A draft may be incomplete, but a value the database refuses (an
  // out-of-range number, a pin outside the city) is caught here, before the
  // uploads, instead of coming back as a generic error.
  const validateDraft = () => {
    const required = t('listing.required')
    for (const s of [1, 2]) {
      const errs = Object.fromEntries(Object.entries(errorsFor(s)).filter(([, msg]) => msg !== required))
      if (Object.keys(errs).length > 0) {
        setStep(s)
        setErrors(errs)
        return false
      }
    }
    return true
  }

  const next = () => { if (validate()) setStep(s => Math.min(s + 1, STEPS.length - 1)) }
  const prev = () => setStep(s => Math.max(s - 1, 0))

  // Throws on the first failed upload (after removing anything already
  // uploaded) so a listing can never publish with fewer images than the
  // agent selected.
  const uploadImages = async () => {
    const urls = []
    const paths = []
    for (const img of images) {
      // Already in storage (editing): keep its place in the order.
      if (img.existing) { urls.push(img.url); continue }
      // Named from the checked type, never the person's file name (lib/uploadNames.js).
      const path = uploadPath(user.id, img.file.type)
      const { error } = await supabase.storage.from('property-images').upload(path, img.file)
      if (error) {
        if (paths.length) await supabase.storage.from('property-images').remove(paths).catch(() => {})
        throw Object.assign(new Error('upload_failed'), { uploadFailed: true })
      }
      paths.push(path)
      const { data: { publicUrl } } = supabase.storage.from('property-images').getPublicUrl(path)
      urls.push(publicUrl)
    }
    return { urls, paths }
  }

  const submit = async (asDraft = false) => {
    if (!asDraft && !validateAll()) return
    if (asDraft && !validateDraft()) return
    // The saved draft is cleared before the save, so leaving mid-save and
    // coming back cannot publish the same listing twice; a failure puts it back.
    let savedDraft = null
    if (!isEdit) {
      try {
        savedDraft = localStorage.getItem(draftKeyFor(user.id))
        localStorage.removeItem(draftKeyFor(user.id))
      } catch { /* storage blocked */ }
    }
    setSubmitting(true)

    let uploadedPaths = []
    try {
      // Agent or not decides agent_id and owner_type, which the ownership
      // guard never lets change afterwards, so a failed lookup must stop the
      // save rather than file an agent's listing as a client's. Before any
      // upload, so a failure leaves nothing behind.
      let role = profile?.role ?? null
      if (!isEdit && !role) {
        const { data, error: roleError } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (roleError || !data) throw roleError ?? new Error('profile role unavailable')
        role = data.role
      }

      const { urls: imageUrls, paths } = await uploadImages()
      uploadedPaths = paths

      // Video rides the same all-or-nothing rule as the photos: a failed
      // upload aborts the submit and removes everything already uploaded.
      let videoUrl = video?.existing ? video.url : null
      if (video && !video.existing) {
        const path = uploadPath(user.id, video.file.type, { prefix: 'video-' })
        const { error: vErr } = await supabase.storage.from('property-images').upload(path, video.file)
        if (vErr) {
          if (uploadedPaths.length) await supabase.storage.from('property-images').remove(uploadedPaths).catch(() => {})
          throw Object.assign(new Error('upload_failed'), { uploadFailed: true })
        }
        uploadedPaths.push(path)
        videoUrl = supabase.storage.from('property-images').getPublicUrl(path).data.publicUrl
      }

      // Fill every language whose tab the agent never opened. Card surfaces
      // resolve titles synchronously and never fetch, so a listing published
      // with only a couple of languages shows the fallback one to every
      // visitor no matter which they pick. The returned maps are used rather
      // than form state, which has not updated yet at this point.
      const translated = await translation.translateAll()
      const columns = { ...formToColumns(form, translated), image_urls: imageUrls, video_url: videoUrl }

      let error
      if (isEdit) {
        // Ownership and status are never part of an edit: status has its own
        // actions on My Listings (pause, mark sold/rented).
        ;({ error } = await supabase.from('properties').update(columns).eq('id', editId))
      } else {
        ;({ error } = await supabase.from('properties').insert({
          ...columns,
          owner_id: user.id,
          agent_id: role === 'agent' ? user.id : null,
          owner_type: role === 'agent' ? 'agent' : 'client',
          status: asDraft ? 'draft' : 'active',
        }))
      }

      if (error) throw error
      if (!isEdit) { try { localStorage.removeItem(draftKeyFor(user.id)) } catch { /* ignore */ } }
      if (isEdit) {
        // The save went through, so photos/video taken out of the listing are
        // no longer referenced anywhere: remove them (own folder only).
        const removed = removedMediaPaths({ before: originalMedia.current, after: [...imageUrls, videoUrl], userId: user.id })
        if (removed.length) await supabase.storage.from('property-images').remove(removed).catch(() => {})
      }
      // Saved either way; My Listings says which languages failed.
      navigate('/my-listings', translated.failed.length ? { state: { translationFailed: translated.failed } } : undefined)
    } catch (err) {
      // Insert failed after upload succeeded — remove the now-orphaned files.
      if (!err?.uploadFailed && uploadedPaths.length) {
        await supabase.storage.from('property-images').remove(uploadedPaths).catch(() => {})
      }
      if (savedDraft) { try { localStorage.setItem(draftKeyFor(user.id), savedDraft) } catch { /* ignore */ } }
      setErrors({ submit: err?.uploadFailed ? t('errors.imageUploadFailed') : friendlySubmitError(err, t) })
    } finally {
      setSubmitting(false)
    }
  }

  // Route is wrapped in ProtectedRoute; this only covers the sign-out-while-open race.
  if (!user) return null

  if (editState === 'loading') return <div className="page">{t('common.loading')}</div>
  if (editState === 'error') {
    return (
      <div className="page">
        <p role="alert">{t('errors.generic')}</p>
        <button className="nl-btn nl-btn-secondary nl-mt" onClick={retryLoad}>{t('common.retry')}</button>
      </div>
    )
  }
  if (editState === 'forbidden') {
    return (
      <div className="page">
        <h1 className="page-title">{t('detail.unavailable')}</h1>
        <button className="nl-btn nl-btn-secondary nl-mt" onClick={() => navigate('/my-listings')}>{t('listing.myListings')}</button>
      </div>
    )
  }

  const stepName = (i) => t(`listing.step.${STEPS[i]}`)
  const last = step === STEPS.length - 1

  return (
    <div className="page container section-tight new-listing-page">
      <header className="nl-head" ref={topRef}>
        <button type="button" onClick={() => navigate(-1)} className="text-link nl-leave" disabled={submitting}>
          <ArrowLeft size={16} aria-hidden="true" />
          {t('common.back')}
        </button>
        <h1 className="page-title">{isEdit ? t('listing.editListing') : t('listing.newListing')}</h1>
        <p className="muted">{t('listing.wizard.stepOf', { n: step + 1, total: STEPS.length })} · {stepName(step)}</p>
      </header>

      {draftRestored && (
        <div role="status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, margin: '0 0 12px', padding: '10px 14px', background: 'var(--fho-orange-tint)', border: '1px solid var(--fho-orange-soft)', borderRadius: 'var(--r-md)', fontSize: 13, color: 'var(--fho-text)' }}>
          <span>{t('listing.draftRestored')}</span>
          <button className="link-btn" style={{ color: 'var(--fho-orange-2)', whiteSpace: 'nowrap' }} onClick={discardDraft}>{t('listing.discardDraft')}</button>
        </div>
      )}

      <div className="nl-layout">
        <nav className="nl-rail" aria-label={t('listing.newListing')}>
          <div className="nl-meter" role="progressbar" aria-label={t('listing.newListing')} aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-valuetext={t('listing.wizard.stepOf', { n: step + 1, total: STEPS.length })}>
            <span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
          </div>
          <ol className="nl-steps">
            {STEPS.map((s, i) => {
              // Jumping back to a completed step is safe (its data is already
              // validated); jumping forward would skip validation on the steps
              // in between, so only i < step is reachable this way.
              const done = i < step
              const current = i === step
              return (
                <li key={s}>
                  <button
                    type="button"
                    className={`nl-step${done ? ' is-done' : ''}${current ? ' is-current' : ''}`}
                    onClick={done ? () => setStep(i) : undefined}
                    disabled={!done}
                    aria-current={current ? 'step' : undefined}
                  >
                    <span className="nl-step-dot">{done ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : i + 1}</span>
                    <span className="nl-step-text">
                      <strong>{stepName(i)}</strong>
                      <small>{t(`listing.wizard.hint.${s}`)}</small>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <div className="nl-main">
      <section className="nl-card" aria-labelledby="nl-step-title">
        <h2 id="nl-step-title" className="nl-card-title">{stepName(step)}</h2>
        <p className="muted nl-card-hint">{t(`listing.wizard.hint.${STEPS[step]}`)}</p>
      <div className="nl-form">
        {step === 0 && (
          <>
            <div className="nl-field">
              <span className="nl-label" id="nl-listing-type">{t('listing.listingType')}</span>
              <div className="nl-radio-group" role="group" aria-labelledby="nl-listing-type">
                {LISTING_TYPES.map(lt => (
                  <button key={lt} type="button" aria-pressed={form.listing_type === lt} className={`nl-radio ${form.listing_type === lt ? 'active' : ''}`} onClick={() => update('listing_type', lt)}>
                    {t(`listing.type.${lt}`)}
                  </button>
                ))}
              </div>
            </div>
            <div className="nl-field">
              <label htmlFor="nl-property-type">{t('search.propertyType')}</label>
              <Select id="nl-property-type" value={form.property_type} onChange={e => update('property_type', e.target.value)}>
                {PROPERTY_TYPES.map(pt => <option key={pt} value={pt}>{t(`search.${pt}`)}</option>)}
              </Select>
            </div>
            <div className="nl-field">
              <label htmlFor="nl-title">{t('listing.title')}</label>
              {/* One selector for both fields: picking a language translates
                  the title and description together, in a single request. */}
              <TranslationBar
                activeLang={translation.activeLang}
                onSelect={translation.selectLanguage}
                filled={lang =>
                  Boolean(form.title_i18n[lang]?.trim() || form.description_i18n[lang]?.trim())
                }
                pendingLangs={translation.pendingLangs}
                state={translation.state}
                translating={translation.translating}
                error={translation.error}
                provider={translation.provider}
                onRegenerate={translation.regenerate}
                onRetry={translation.retry}
                canRegenerate={translation.canRegenerate}
              />
              <input
                id="nl-title"
                type="text"
                maxLength={FORM_LIMITS.listingTitle}
                value={translation.title}
                onChange={e => {
                  translation.editTitle(e.target.value)
                  if (errors.title) setErrors(prev => ({ ...prev, title: undefined }))
                }}
                // On a non-source language with nothing translated yet, the
                // Albanian itself is the most useful placeholder — it shows
                // what is about to be translated instead of a blank box.
                placeholder={
                  translation.activeLang === 'sq'
                    ? t('listing.titlePlaceholder')
                    : translation.sourceTitle || t('listing.titlePlaceholder')
                }
              />
              {errors.title && <span className="nl-error">{errors.title}</span>}
              {warns.filter((w) => w.kind === 'deal').map((w) => (
                <span key="deal" className="nl-warn" role="status">{t(w.says === 'rent' ? 'listing.warnTitleRent' : 'listing.warnTitleSale')}</span>
              ))}
            </div>
            <div className="nl-field">
              <label htmlFor="nl-description">{t('listing.description')}</label>
              <textarea
                id="nl-description"
                rows={4}
                maxLength={FORM_LIMITS.listingDescription}
                value={translation.description}
                onChange={e => {
                  translation.editDescription(e.target.value)
                  if (errors.description) setErrors(prev => ({ ...prev, description: undefined }))
                }}
                placeholder={
                  translation.activeLang === 'sq'
                    ? t('listing.descriptionPlaceholder')
                    : translation.sourceDescription || t('listing.descriptionPlaceholder')
                }
              />
              {errors.description && <span className="nl-error">{errors.description}</span>}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="nl-field">
              <label htmlFor="nl-city">{t('listing.city')}</label>
              <Select id="nl-city" value={form.city} onChange={e => selectCity(e.target.value)}>
                {CITIES.map(c => <option key={c} value={c}>{cityLabel(c)}</option>)}
              </Select>
              {errors.city && <span className="nl-error">{errors.city}</span>}
              {warns.filter((w) => w.kind === 'city').map((w) => (
                <span key="city" className="nl-warn" role="status">{t('listing.warnTitleCity', { named: cityLabel(w.says), picked: cityLabel(form.city) })}</span>
              ))}
            </div>
            {zonesFor(form.city).length > 0 && (
              <div className="nl-field">
                <label htmlFor="nl-zone">{t('listing.zone')}</label>
                <Select id="nl-zone" value={form.zone} onChange={e => update('zone', e.target.value)}>
                  <option value="">{t('listing.zoneNone')}</option>
                  {zonesFor(form.city).map(z => <option key={z} value={z}>{z}</option>)}
                </Select>
              </div>
            )}
            <div className="nl-field">
              <label htmlFor="nl-address">{t('listing.address')}</label>
              <RoadField
                id="nl-address"
                city={form.city}
                value={form.address}
                placeholder={t('listing.addressPlaceholder')}
                onChange={val => update('address', val.slice(0, FORM_LIMITS.listingAddress))}
                // Picking a road frames the map; it never sets the property's
                // position. That still comes from the marker.
                onSelectRoad={road => { cityLookup.current = ''; setMapFocus({ latitude: road.latitude, longitude: road.longitude }) }}
              />
            </div>
            <div className="nl-field">
              <span className="nl-label">{t('listing.pinLocation')}</span>
              <div className="map-wrapper" style={{ height: 260 }}>
                {GOOGLE_MAPS_KEY ? (
                  <GooglePinMap
                    center={form.latitude != null && form.longitude != null ? [form.latitude, form.longitude] : TIRANA_CENTER}
                    zoom={form.latitude != null ? 15 : 12}
                    focus={mapFocus}
                    focusZoom={STREET_ZOOM}
                    position={form.latitude != null && form.longitude != null ? [form.latitude, form.longitude] : null}
                    onPick={({ lat, lng }) => {
                      update('latitude', lat)
                      update('longitude', lng)
                    }}
                  />
                ) : (
                  <MapContainer
                    center={form.latitude != null && form.longitude != null ? [form.latitude, form.longitude] : TIRANA_CENTER}
                    zoom={form.latitude != null ? 15 : 12}
                    scrollWheelZoom={false}
                    zoomControl={false}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <ZoomControl position="topleft" zoomInTitle={t('map.zoomIn')} zoomOutTitle={t('map.zoomOut')} />
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <MapFocus focus={mapFocus} />
                    <MapSizeFix />
                    <MapClickPicker onPick={({ lat, lng }) => {
                      update('latitude', Number(lat.toFixed(6)))
                      update('longitude', Number(lng.toFixed(6)))
                    }} />
                    {form.latitude != null && form.longitude != null && (
                      <Marker
                        position={[form.latitude, form.longitude]}
                        icon={getMarkerIcon(form.listing_type)}
                        draggable
                        eventHandlers={{
                          dragend: (e) => {
                            const { lat, lng } = e.target.getLatLng()
                            update('latitude', Number(lat.toFixed(6)))
                            update('longitude', Number(lng.toFixed(6)))
                          },
                        }}
                      />
                    )}
                  </MapContainer>
                )}

                {/* The drag affordance. A pin that happens to be draggable
                    looks exactly like one that is not, and an agent who never
                    discovers it publishes wherever the first click landed. */}
                {form.latitude != null && form.longitude != null && (
                  <div className="nl-map-hint">
                    <Move size={12} aria-hidden="true" className="nl-accent" />
                    {t('listing.dragMarker')}
                  </div>
                )}
              </div>

              {errors.pin && <span className="nl-error" role="alert">{errors.pin}</span>}
              <span className="nl-note">
                {form.latitude != null && form.longitude != null
                  ? t('listing.pinAdjustHint')
                  : t('listing.pinOrderHint')}
              </span>
              {/* Coordinate readout only — with no pin there is nothing to
                  read out, and the instruction above has already said what to
                  do. Two lines of advice read as one confused one. */}
              {form.latitude != null && form.longitude != null && (
                <span className="nl-note nl-mono">
                  {form.latitude}, {form.longitude}
                </span>
              )}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="nl-row">
              <div className="nl-field" style={{ flex: 2 }}>
                <label htmlFor="nl-price">{t('listing.price')}</label>
                <input id="nl-price" type="number" min="0" max={MAX_PRICE} value={form.price} onChange={e => update('price', e.target.value)} placeholder="0" />
                {errors.price && <span className="nl-error">{errors.price}</span>}
              </div>
              <div className="nl-field" style={{ flex: 1 }}>
                <label htmlFor="nl-currency">{t('listing.currency')}</label>
                <Select id="nl-currency" value={form.currency} onChange={e => update('currency', e.target.value)}>
                  <option value="EUR">EUR</option>
                  <option value="ALL">ALL</option>
                  <option value="USD">USD</option>
                </Select>
              </div>
            </div>
            <div className="nl-field">
              <label htmlFor="nl-sqft">{t('listing.surface')} (m²)</label>
              <input id="nl-sqft" type="number" min="1" max={MAX_SQFT} value={form.sqft} onChange={e => update('sqft', e.target.value)} placeholder="0" />
              {errors.sqft && <span className="nl-error">{errors.sqft}</span>}
            </div>
            <div className="nl-row">
              <div className="nl-field">
                <label htmlFor="nl-beds">{t('property.beds')}</label>
                <input id="nl-beds" type="number" min="0" max={MAX_BEDS} value={form.beds} onChange={e => update('beds', e.target.value)} placeholder="0" />
                {errors.beds && <span className="nl-error">{errors.beds}</span>}
              </div>
              <div className="nl-field">
                <label htmlFor="nl-baths">{t('property.baths')}</label>
                <input id="nl-baths" type="number" min="0" max={MAX_BATHS} value={form.baths} onChange={e => update('baths', e.target.value)} placeholder="0" />
                {errors.baths && <span className="nl-error">{errors.baths}</span>}
              </div>
            </div>
            <div className="nl-row">
              <div className="nl-field">
                <label htmlFor="nl-floor">{t('listing.floor')}</label>
                <input id="nl-floor" type="number" min={MIN_FLOOR} max={MAX_FLOOR} value={form.floor} onChange={e => update('floor', e.target.value)} placeholder="0" />
                {errors.floor && <span className="nl-error">{errors.floor}</span>}
              </div>
              <div className="nl-field">
                <label htmlFor="nl-total-floors">{t('listing.totalFloors')}</label>
                <input id="nl-total-floors" type="number" min="1" max={MAX_FLOOR} value={form.total_floors} onChange={e => update('total_floors', e.target.value)} placeholder="0" />
                {errors.total_floors && <span className="nl-error">{errors.total_floors}</span>}
              </div>
              <div className="nl-field">
                <label htmlFor="nl-year">{t('listing.yearBuilt')}</label>
                <input id="nl-year" type="number" min={MIN_YEAR} max={MAX_YEAR} value={form.year_built} onChange={e => update('year_built', e.target.value)} />
                {errors.year_built && <span className="nl-error">{errors.year_built}</span>}
              </div>
            </div>
            <div className="nl-field">
              <span className="nl-label" id="nl-features">{t('listing.features')}</span>
              <div className="nl-chips" role="group" aria-labelledby="nl-features">
                {FEATURES_LIST.map(f => (
                  <button key={f} type="button" aria-pressed={form.features.includes(f)} className={`nl-chip ${form.features.includes(f) ? 'active' : ''}`} onClick={() => toggleFeature(f)}>
                    {t(`listing.feature.${f}`)}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="nl-field">
              <label htmlFor="nl-images">{t('listing.images')} ({images.length}/{MAX_IMAGES})</label>
              <button type="button" id="nl-images" className="nl-upload-zone" onClick={() => fileInputRef.current?.click()} aria-describedby={errors.images ? 'nl-images-error' : undefined}>
                <Upload size={24} aria-hidden="true" />
                <span>{t('listing.dropImages')}</span>
                <span style={{ fontSize: 11, color: 'var(--fho-text-muted)' }}>{t('listing.minImages', { min: MIN_IMAGES })}</span>
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" multiple hidden onChange={handleImages} />
              {errors.images && <span id="nl-images-error" className="nl-error" role="alert">{errors.images}</span>}
            </div>
            {images.length > 0 && (
              <div className="nl-image-grid">
                {images.map((img, i) => (
                  <div key={i} className="nl-image-thumb">
                    <img src={img.preview} alt="" />
                    {i === 0 && <span className="nl-cover-badge">{t('listing.cover')}</span>}
                    <button type="button" className="nl-image-remove" onClick={() => removeImage(i)} aria-label={t('listing.removePhoto')}><X size={14} aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
            )}
            <div className="nl-field">
              <label htmlFor="nl-video">{t('listing.videoUpload')}</label>
              {video ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', border: '1px solid var(--fho-border)', borderRadius: 'var(--r-md)', background: 'var(--fho-surface-2)' }}>
                  <Film size={18} style={{ color: 'var(--fho-orange-1)', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fho-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{video.existing ? t('listing.currentVideo') : video.file.name}</div>
                    {!video.existing && <div style={{ fontSize: 11, color: 'var(--fho-text-muted)' }}>{t('listing.fileSizeMb', { size: (video.file.size / (1024 * 1024)).toFixed(1) })}</div>}
                  </div>
                  <button type="button" className="nl-image-remove" style={{ position: 'static' }} onClick={removeVideo} aria-label={t('listing.removeVideo')}><X size={14} aria-hidden="true" /></button>
                </div>
              ) : (
                <button
                  type="button"
                  id="nl-video"
                  className="nl-upload-zone"
                  style={{ padding: 20 }}
                  onClick={() => videoInputRef.current?.click()}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); handleVideo(e.dataTransfer.files?.[0]) }}
                >
                  <Film size={22} aria-hidden="true" />
                  <span style={{ fontSize: 12 }}>{t('listing.dropVideo')}</span>
                </button>
              )}
              <input ref={videoInputRef} type="file" accept="video/mp4, video/quicktime" hidden onChange={e => { handleVideo(e.target.files?.[0]); e.target.value = '' }} />
              {errors.video && <span className="nl-error">{errors.video}</span>}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div className="nl-field">
              <label htmlFor="nl-phone">{t('listing.phone')}</label>
              <input id="nl-phone" type="tel" value={form.contact_phone} onChange={e => { update('contact_phone', e.target.value); if (errors.phone) setErrors(prev => ({ ...prev, phone: undefined })) }} placeholder="+355 69..." />
              {errors.phone && <span className="nl-error">{errors.phone}</span>}
            </div>
            <div className="nl-field">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={form.whatsapp_enabled} onChange={e => update('whatsapp_enabled', e.target.checked)} />
                WhatsApp
              </label>
            </div>
            <div className="nl-field">
              <label htmlFor="nl-email">{t('listing.email')}</label>
              <input id="nl-email" type="email" maxLength={FORM_LIMITS.email} value={form.contact_email} onChange={e => { update('contact_email', e.target.value); if (errors.email) setErrors(prev => ({ ...prev, email: undefined })) }} placeholder="john.doe@gmail.com" />
              {errors.email && <span className="nl-error">{errors.email}</span>}
            </div>
            {errors.submit && <div className="nl-error" style={{ marginBottom: 12 }}>{errors.submit}</div>}
          </>
        )}
      </div>
      </section>

          {/* Stays at the bottom of the screen while the form scrolls, and
              stops where the form ends, so it never covers the footer. */}
          <div className="nl-bar">
            {step > 0 ? (
              <button type="button" className="btn btn-outline" onClick={prev} aria-label={t('listing.back')} disabled={submitting}>
                <ArrowLeft size={16} aria-hidden="true" />
                <span className="nl-bar-label">{t('listing.back')}</span>
              </button>
            ) : <span />}
            <span className="nl-bar-count" aria-hidden="true">{step + 1} / {STEPS.length}</span>
            <div className="nl-bar-end">
              {last && !isEdit && (
                <button type="button" className="btn btn-outline" onClick={() => submit(true)} disabled={submitting}>{t('listing.saveDraft')}</button>
              )}
              {last ? (
                <button type="button" className="btn btn-primary" onClick={() => submit(false)} disabled={submitting}>
                  {submitting ? t('common.loading') : isEdit ? t('listing.saveChanges') : t('listing.publish')}
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={next}>
                  <span className="nl-bar-label">{t('listing.wizard.continueTo', { step: stepName(step + 1) })}</span>
                  <span className="nl-bar-short">{t('listing.next')}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        <aside className="nl-preview" aria-label={t('listing.wizard.preview')}>
          <p className="eyebrow">{t('listing.wizard.preview')}</p>
          <ListingPreview form={form} photo={images[0]?.preview} />
          <p className="muted small">{t('listing.wizard.previewHint')}</p>
        </aside>
      </div>
    </div>
  )
}

// How the listing will look in search results, from what is typed so far.
function ListingPreview({ form, photo }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const title = form.title_i18n?.[lang] || form.title_i18n?.sq || Object.values(form.title_i18n ?? {}).find(Boolean)
  const price = Number(form.price)
  const place = [form.zone, form.city ? cityLabel(form.city) : ''].filter(Boolean).join(', ')
  const facts = [
    form.beds !== '' && [BedDouble, form.beds],
    form.baths !== '' && [Bath, form.baths],
    form.sqft !== '' && [Ruler, `${form.sqft} ${t('property.sqft')}`],
  ].filter(Boolean)
  return (
    <article className="card nl-preview-card">
      <div className="card-media">
        {photo ? <img src={photo} alt="" /> : <span className="nl-preview-empty"><ImageIcon size={28} aria-hidden="true" /></span>}
        <span className="badge">{t(form.listing_type === 'rent' ? 'detail.forRent' : 'detail.forSale')}</span>
      </div>
      <div className="card-body">
        <p className="card-price">{price > 0 ? formatPrice(price, lang, form.currency) : '—'}</p>
        <h3 className={`card-title${title ? '' : ' muted'}`}>{title || t('listing.wizard.untitled')}</h3>
        {place && (
          <p className="card-place">
            <MapPin size={14} aria-hidden="true" />
            {place}
          </p>
        )}
        {facts.length > 0 && (
          <ul className="card-facts">
            {facts.map(([Icon, value], i) => (
              <li key={i}><Icon size={16} aria-hidden="true" />{value}</li>
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}
