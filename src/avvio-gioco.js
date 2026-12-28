import { televisoreRiconosciuto } from './tv/dispositivo.js';

if (window.top === window && televisoreRiconosciuto(navigator.userAgent) &&
    !new URLSearchParams(location.search).has('gioco')) {
  location.replace(new URL('./tv.html', location.href));
} else {
  void import('./main.js');
}
