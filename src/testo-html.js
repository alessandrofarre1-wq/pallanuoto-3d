// Testo semplice inserito fra tag HTML (nomi scelti in Carriera, titoli e dettagli di gara).
export const testoHtml = valore => String(valore).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
