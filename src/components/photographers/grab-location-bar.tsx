'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Navigation,
  MapPin,
  Check,
  X,
  Loader2,
  Clock,
  Coffee,
  Building2,
  TreePine,
  Landmark,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  getCurrentUserCoordinates,
  reverseGeocodeLocation,
  searchGeocodedLocations,
  POPULAR_SHOOTING_SPOTS,
} from '@/lib/geolocation'

export interface ActiveLocationCenter {
  lat: number
  lng: number
  name: string
  district?: string
  city?: string
  isGps: boolean
}

interface GeoSuggestion {
  name: string
  address: string
  displayName?: string
  lat: number
  lng: number
  lon?: number
  category?: string
}

interface GrabLocationBarProps {
  activeCenter: ActiveLocationCenter
  onSelectCenter: (center: ActiveLocationCenter) => void
  onModeChange?: (mode: 'gps' | 'custom') => void
  currentMode: 'gps' | 'custom'
  gpsError: string | null
  setGpsError: (err: string | null) => void
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debouncedValue
}

function SpotIcon({ category }: { category?: string }) {
  const cat = (category || '').toLowerCase()
  if (cat.includes('cafe') || cat.includes('coffee'))
    return <Coffee className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
  if (cat.includes('studio') || cat.includes('building'))
    return <Building2 className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
  if (cat.includes('park') || cat.includes('công viên'))
    return <TreePine className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
  if (cat.includes('landmark') || cat.includes('biểu tượng'))
    return <Landmark className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
  return <MapPin className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
}

export default function GrabLocationBar({
  activeCenter,
  onSelectCenter,
  onModeChange,
  gpsError,
  setGpsError,
}: GrabLocationBarProps) {
  const [isLocating, setIsLocating] = useState(false)
  const [searchQuery, setSearchQuery] = useState(activeCenter.name || '')
  const [suggestions, setSuggestions] = useState<GeoSuggestion[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const [recentSelections, setRecentSelections] = useState<GeoSuggestion[]>([])

  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const isSelectingRef = useRef(false)
  const isUserTypingRef = useRef(false)
  const debouncedQuery = useDebounce(searchQuery, 300)

  // Keep top input strictly synced with shared activeCenter (selectedLocation)
  useEffect(() => {
    if (!isUserTypingRef.current && activeCenter.name) {
      isSelectingRef.current = true
      setSearchQuery(activeCenter.name)
    }
  }, [activeCenter.name])

  useEffect(() => {
    if (isSelectingRef.current) {
      isSelectingRef.current = false
      return
    }
    const clean = debouncedQuery.trim()
    if (!clean || clean.length < 2) {
      setSuggestions([])
      setIsSearching(false)
      return
    }
    let cancelled = false
    setIsSearching(true)
    searchGeocodedLocations(clean)
      .then((results) => {
        if (!cancelled) {
          setSuggestions(results.slice(0, 5))
          setShowDropdown(true)
        }
      })
      .catch(() => {
        if (!cancelled) setSuggestions([])
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false)
      })
    return () => {
      cancelled = true
    }
  }, [debouncedQuery])

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
        setActiveIdx(-1)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const handleLocateGPS = async () => {
    setIsLocating(true)
    setGpsError(null)
    try {
      const coords = await getCurrentUserCoordinates()
      const geo = await reverseGeocodeLocation(coords.latitude, coords.longitude)
      onSelectCenter({
        lat: coords.latitude,
        lng: coords.longitude,
        name: geo.formattedAddress,
        district: geo.district,
        city: geo.city,
        isGps: true,
      })
      onModeChange?.('gps')
      setSearchQuery(geo.formattedAddress)
      setShowDropdown(false)
    } catch (err: any) {
      setGpsError(err?.message || 'Không lấy được vị trí GPS. Hãy chọn điểm chụp thủ công.')
    } finally {
      setIsLocating(false)
    }
  }

  const handleSelectSuggestion = useCallback(
    (item: GeoSuggestion) => {
      isSelectingRef.current = true
      const lat = item.lat
      const lon = item.lon ?? item.lng
      const placeDisplayName = item.displayName || item.name || item.address

      onSelectCenter({
        lat,
        lng: lon,
        name: placeDisplayName,
        district: item.address ? item.address.split(',')[0].trim() : undefined,
        isGps: false,
      })
      onModeChange?.('custom')

      setRecentSelections((prev) => {
        const filtered = prev.filter(
          (r) => !(Math.abs(r.lat - lat) < 0.001 && Math.abs(r.lng - lon) < 0.001)
        )
        return [item, ...filtered].slice(0, 3)
      })

      setSearchQuery(placeDisplayName)
      isUserTypingRef.current = false
      setSuggestions([])
      setShowDropdown(false)
      setActiveIdx(-1)
    },
    [onSelectCenter, onModeChange]
  )

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || suggestions.length === 0) {
      if (e.key === 'Enter' && searchQuery.trim().length >= 2) {
        e.preventDefault()
        setIsSearching(true)
        searchGeocodedLocations(searchQuery.trim()).then((results) => {
          setIsSearching(false)
          if (results.length > 0) {
            handleSelectSuggestion(results[0])
          }
        })
      }
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const pick = activeIdx >= 0 ? suggestions[activeIdx] : suggestions[0]
      if (pick) handleSelectSuggestion(pick)
    } else if (e.key === 'Escape') {
      setShowDropdown(false)
      setActiveIdx(-1)
      inputRef.current?.blur()
    }
  }

  return (
    <div className="relative w-full md:w-80 shrink-0" ref={dropdownRef}>
      <div className="relative flex items-center">
        <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-600 pointer-events-none" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={activeCenter.name || 'Chọn điểm chụp (Quận 1, Landmark 81...)'}
          value={searchQuery}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            isUserTypingRef.current = true
            setSearchQuery(e.target.value)
            setShowDropdown(true)
            setActiveIdx(-1)
          }}
          onFocus={() => setShowDropdown(true)}
          onBlur={() => {
            setTimeout(() => {
              isUserTypingRef.current = false
              if (!searchQuery.trim() && activeCenter.name) {
                isSelectingRef.current = true
                setSearchQuery(activeCenter.name)
              }
            }, 150)
          }}
          onKeyDown={handleKeyDown}
          className="pl-9 pr-20 h-11 rounded-xl text-xs border-slate-200 focus:border-rose-500 focus:ring-rose-500 bg-white"
        />

        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {isSearching && <Loader2 className="w-3.5 h-3.5 text-rose-600 animate-spin" />}
          {searchQuery && !isSearching && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setSuggestions([])
                inputRef.current?.focus()
              }}
              className="p-1 text-slate-500 hover:text-slate-800 transition-colors"
              aria-label="Xóa điểm chụp"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleLocateGPS}
            disabled={isLocating}
            title="Dùng vị trí GPS hiện tại"
            className={`p-1.5 rounded-lg transition-colors border ${
              activeCenter.isGps
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
            }`}
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Navigation className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {gpsError && (
        <p className="text-[11px] text-rose-700 mt-1 flex items-center justify-between gap-2">
          <span className="truncate">{gpsError}</span>
          <button
            type="button"
            onClick={() => setGpsError(null)}
            className="text-slate-500 hover:text-slate-800 shrink-0"
            aria-label="Đóng thông báo"
          >
            ×
          </button>
        </p>
      )}

      {/* Popover dropdown: gợi ý OpenStreetMap + Điểm hot + Gần đây */}
      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 max-h-72 overflow-y-auto">
          {isSearching && (
            <div className="px-4 py-3 flex items-center gap-2.5 text-xs text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-rose-600 flex-shrink-0" />
              Đang tìm kiếm trên OpenStreetMap...
            </div>
          )}

          {!isSearching && suggestions.length > 0 && (
            <div className="border-b border-slate-100">
              <div className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 bg-slate-50 border-b border-slate-100">
                📍 {suggestions.length} kết quả phù hợp
              </div>
              {suggestions.map((item, idx) => {
                const parts = (item.displayName || item.name || '').split(',').map((p) => p.trim())
                const title = item.name || parts[0]
                const cleanSubtitle =
                  parts.slice(1).filter((p) => !/^\d{5,6}$/.test(p) && p !== 'Việt Nam').join(', ') ||
                  item.address
                return (
                  <button
                    key={`${item.lat}-${item.lng}-${idx}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      handleSelectSuggestion(item)
                    }}
                    onMouseEnter={() => setActiveIdx(idx)}
                    className={`w-full px-3.5 py-2 text-left flex items-start gap-2.5 border-b border-slate-100 last:border-0 transition-colors ${
                      activeIdx === idx ? 'bg-rose-50' : 'hover:bg-rose-50/60'
                    }`}
                  >
                    <SpotIcon category={item.category} />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-xs text-slate-900 truncate">{title}</p>
                      <p className="text-xs text-slate-600 truncate mt-0.5">
                        {cleanSubtitle || item.displayName || item.address}
                      </p>
                    </div>
                    {activeIdx === idx && <Check className="w-3.5 h-3.5 text-rose-600 flex-shrink-0 self-center" />}
                  </button>
                )
              })}
            </div>
          )}

          {/* Hot spots & Recent inside popover only */}
          <div className="p-3 space-y-2.5 bg-slate-50/60">
            <div>
              <p className="text-[11px] font-bold text-slate-600 mb-1.5">🔥 Điểm hot</p>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_SHOOTING_SPOTS.slice(0, 6).map((spot) => {
                  const isActive = activeCenter.name.includes(spot.name)
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        handleSelectSuggestion({
                          name: spot.name,
                          address: spot.address,
                          lat: spot.lat,
                          lng: spot.lng,
                          category: spot.category,
                        })
                      }}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-rose-200 hover:text-rose-700'
                      }`}
                    >
                      {spot.name.split('&')[0].trim()}
                    </button>
                  )
                })}
              </div>
            </div>

            {recentSelections.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-slate-600 mb-1.5 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Gần đây
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {recentSelections.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        handleSelectSuggestion(item)
                      }}
                      className="px-2 py-1 rounded-lg text-xs font-semibold border bg-white text-slate-700 border-slate-200 hover:border-rose-200 hover:text-rose-700 max-w-[160px] truncate"
                    >
                      📍 {item.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
