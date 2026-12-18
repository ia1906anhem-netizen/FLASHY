'use client'

import 'leaflet/dist/leaflet.css'
import React, { useEffect, useRef, useState, useCallback } from 'react'
import L from 'leaflet'
import { Search, Navigation, MapPin, Loader2, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export interface MapPickerLocation {
  lat: number
  lng: number
  address: string
}

interface MapPickerProps {
  value?: { lat: number; lng: number; address?: string }
  onChange?: (location: MapPickerLocation) => void
  defaultCenter?: { lat: number; lng: number }
  heightClassName?: string
  placeholder?: string
}

interface NominatimResult {
  place_id: number
  lat: string
  lon: string
  display_name: string
}

const DEFAULT_CENTER = { lat: 10.7769, lng: 106.7009 } // Trung tâm TP. Hồ Chí Minh

// Fix Leaflet default icon asset paths in Next.js App Router
function fixLeafletDefaultIcon() {
  if (typeof window === 'undefined') return
  delete (L.Icon.Default.prototype as any)._getIconUrl
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  })
}

function createPinIcon() {
  return L.divIcon({
    className: 'flashy-map-picker-pin',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="width:32px;height:32px;border-radius:9999px;background:#0f172a;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;">
        <div style="width:10px;height:10px;border-radius:9999px;background:#f43f5e;"></div>
      </div>
      <div style="width:2px;height:8px;background:#0f172a;margin-top:-2px;"></div>
    </div>`,
    iconSize: [32, 40],
    iconAnchor: [16, 40],
  })
}

export default function MapPicker({
  value,
  onChange,
  defaultCenter = DEFAULT_CENTER,
  heightClassName = 'h-[340px]',
  placeholder = 'Tìm địa chỉ chụp tại Việt Nam (VD: Bến Bạch Đằng, Hồ Hoàn Kiếm...)',
}: MapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const initialLat = value?.lat ?? defaultCenter.lat
  const initialLng = value?.lng ?? defaultCenter.lng

  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  })
  const [selectedAddress, setSelectedAddress] = useState<string>(value?.address || '')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([])
  const [isSearching, setIsSearching] = useState<boolean>(false)
  const [isReverseGeocoding, setIsReverseGeocoding] = useState<boolean>(false)
  const [isLocating, setIsLocating] = useState<boolean>(false)
  const [showDropdown, setShowDropdown] = useState<boolean>(false)
  const [geoError, setGeoError] = useState<string | null>(null)

  const dropdownWrapperRef = useRef<HTMLDivElement>(null)

  // Reverse geocoding via free Nominatim API
  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    setIsReverseGeocoding(true)
    const fallbackAddress = `${lat.toFixed(5)}, ${lng.toFixed(5)}`
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=vi`
      const res = await fetch(url, {
        headers: { 'Accept-Language': 'vi' },
      })
      let address = fallbackAddress
      if (res.ok) {
        const data = await res.json()
        if (data?.display_name) {
          address = data.display_name
        }
      }
      setSelectedAddress(address)
      onChangeRef.current?.({ lat, lng, address })
    } catch {
      setSelectedAddress(fallbackAddress)
      onChangeRef.current?.({ lat, lng, address: fallbackAddress })
    } finally {
      setIsReverseGeocoding(false)
    }
  }, [])

  // Initialize Leaflet map once on client
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    fixLeafletDefaultIcon()

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 14,
      zoomControl: true,
    })

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
    }).addTo(map)

    const marker = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map)

    marker.on('dragend', () => {
      const pos = marker.getLatLng()
      setCoords({ lat: pos.lat, lng: pos.lng })
      reverseGeocode(pos.lat, pos.lng)
    })

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng
      marker.setLatLng([lat, lng])
      setCoords({ lat, lng })
      reverseGeocode(lat, lng)
    })

    mapRef.current = map
    markerRef.current = marker

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync external coordinate updates
  useEffect(() => {
    if (typeof value?.lat !== 'number' || typeof value?.lng !== 'number') return
    if (!mapRef.current || !markerRef.current) return

    const sameLat = Math.abs(value.lat - coords.lat) < 0.00001
    const sameLng = Math.abs(value.lng - coords.lng) < 0.00001
    if (!sameLat || !sameLng) {
      markerRef.current.setLatLng([value.lat, value.lng])
      mapRef.current.flyTo([value.lat, value.lng], 15, { animate: true, duration: 0.8 })
      setCoords({ lat: value.lat, lng: value.lng })
    }
    if (value.address && value.address !== selectedAddress) {
      setSelectedAddress(value.address)
    }
  }, [value?.lat, value?.lng, value?.address, coords.lat, coords.lng, selectedAddress])

  // Debounced Nominatim search (Vietnam)
  useEffect(() => {
    const clean = searchQuery.trim()
    if (clean.length < 2) {
      setSuggestions([])
      setIsSearching(false)
      return
    }

    let cancelled = false
    setIsSearching(true)
    const timer = setTimeout(async () => {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          clean
        )}&countrycodes=vn&limit=5&accept-language=vi`
        const res = await fetch(url, {
          headers: { 'Accept-Language': 'vi' },
        })
        if (!cancelled && res.ok) {
          const data = await res.json()
          setSuggestions(Array.isArray(data) ? data : [])
          setShowDropdown(true)
        }
      } catch {
        if (!cancelled) setSuggestions([])
      } finally {
        if (!cancelled) setIsSearching(false)
      }
    }, 350)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [searchQuery])

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownWrapperRef.current && !dropdownWrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const handleSelectSuggestion = (item: NominatimResult) => {
    const lat = parseFloat(item.lat)
    const lng = parseFloat(item.lon)
    if (Number.isNaN(lat) || Number.isNaN(lng)) return

    setCoords({ lat, lng })
    setSelectedAddress(item.display_name)
    setSearchQuery(item.display_name)
    setShowDropdown(false)
    setGeoError(null)

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng])
    }
    if (mapRef.current) {
      mapRef.current.flyTo([lat, lng], 16, { animate: true, duration: 1.0 })
    }

    onChangeRef.current?.({ lat, lng, address: item.display_name })
  }

  const handleUseCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Trình duyệt không hỗ trợ định vị GPS.')
      return
    }

    setIsLocating(true)
    setGeoError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude
        const lng = position.coords.longitude
        setCoords({ lat, lng })

        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng])
        }
        if (mapRef.current) {
          mapRef.current.flyTo([lat, lng], 16, { animate: true, duration: 1.0 })
        }

        reverseGeocode(lat, lng)
        setIsLocating(false)
      },
      () => {
        setGeoError('Không thể lấy vị trí hiện tại. Vui lòng cấp quyền định vị hoặc chọn trực tiếp trên bản đồ.')
        setIsLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <div className="space-y-3">
      {/* Search bar + Current Location button */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1" ref={dropdownWrapperRef}>
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setShowDropdown(true)
            }}
            onFocus={() => {
              if (suggestions.length > 0) setShowDropdown(true)
            }}
            placeholder={placeholder}
            className="pl-10 pr-9 h-10 rounded-xl text-xs bg-white border-slate-200"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {isSearching && <Loader2 className="w-3.5 h-3.5 text-slate-600 animate-spin" />}
            {searchQuery && !isSearching && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSuggestions([])
                  setShowDropdown(false)
                }}
                className="text-slate-500 hover:text-slate-800"
                aria-label="Xóa tìm kiếm"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {showDropdown && (isSearching || suggestions.length > 0) && (
            <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl border border-slate-200 shadow-xl z-[1000] overflow-hidden">
              {isSearching && (
                <div className="px-4 py-3 text-xs text-slate-600 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Đang tìm địa chỉ trên OpenStreetMap...
                </div>
              )}
              {!isSearching &&
                suggestions.map((item) => (
                  <button
                    key={item.place_id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      handleSelectSuggestion(item)
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs hover:bg-slate-50 border-b border-slate-100 last:border-0 flex items-start gap-2 transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-rose-600 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-800 line-clamp-2">{item.display_name}</span>
                  </button>
                ))}
            </div>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleUseCurrentLocation}
          disabled={isLocating}
          className="h-10 px-3.5 rounded-xl text-xs font-bold border-slate-200 hover:bg-slate-100 shrink-0"
        >
          {isLocating ? (
            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
          ) : (
            <Navigation className="w-3.5 h-3.5 mr-1.5 text-emerald-700" />
          )}
          Dùng vị trí hiện tại
        </Button>
      </div>

      {geoError && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {geoError}
        </p>
      )}

      {/* Map Container */}
      <div className={`relative w-full ${heightClassName} rounded-2xl overflow-hidden border border-slate-200 bg-slate-100`}>
        <div ref={containerRef} className="w-full h-full z-0" />
      </div>

      {/* Selected Coordinates & Reverse-Geocoded Address */}
      <div className="flex items-start justify-between gap-3 text-xs bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5">
        <div className="flex items-start gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">
              {isReverseGeocoding
                ? 'Đang xác định địa chỉ...'
                : selectedAddress || 'Bấm lên bản đồ hoặc kéo thả ghim để chọn vị trí'}
            </p>
            <p className="text-slate-600 font-mono text-[11px] mt-0.5">
              {coords.lat.toFixed(5)}°N, {coords.lng.toFixed(5)}°E
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
