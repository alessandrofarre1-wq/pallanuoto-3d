export function televisoreRiconosciuto(userAgent) {
  return /Smart[- ]?TV|Tizen.+TV|Web[O0]S|NetCast|BRAVIA|CrKey|Android TV|Google[ -]?TV|HbbTV|VIERA|VIDAA|\bAFT[A-Z0-9]+\b|TV[ -]?Bro/i.test(userAgent);
}
