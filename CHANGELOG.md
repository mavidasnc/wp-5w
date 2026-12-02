# Changelog

Tutte le modifiche rilevanti del plugin. Formato basato su [Keep a Changelog](https://keepachangelog.com/it/1.1.0/), versioni [SemVer](https://semver.org/lang/it/).

## [0.22.0] — 2026-12-02

Grafici più informativi in Oggi, Visitatori e Articoli. Nessuna tabella nuova, nessuna migrazione dello schema e nessun evento cron nuovo.

### Added
- **Oggi, andamento orario: due giorni fa e media degli ultimi 28 giorni.** Due nuove serie nel grafico (`hourly.twodays` e `hourly.avg28` di `GET /admin/today`). La media di 28 giorni è la linea più spessa, perché è il riferimento storico; usa i giorni di `TodayWindow::days()` come la media di 7 giorni, quindi senza il primo giorno di raccolta. «Due giorni fa» è `null` se precede il primo giorno di raccolta. Le barre orarie delle due nuove serie partono nascoste (con cinque serie sarebbero troppo strette) e si accendono dalla legenda. Nessun nuovo KPI.
- **Visitatori, ultimi 6 mesi: previsione del mese in corso** (`half_year.forecast`, `Support\Months::forecast()`): media al giorno dei giorni del mese già finiti con dati, oggi escluso, per i giorni del mese; `null` il primo del mese. Nel grafico è una barra chiara impilata sopra quella reale (il tooltip mostra il totale previsto), nella tabella compare accanto ai totali del mese in corso.

### Changed
- **Articoli: il grafico di ogni riga copre gli ultimi 28 giorni** (era 7), con barre sottili, una per giorno. La colonna «Settimana» degli ultimi articoli resta sugli ultimi 7 giorni.

## [0.21.0] — 2026-11-10

### Added
- **Modale delle provenienze nella scheda Oggi** (tabella «Pagine viste oggi»): il titolo di una pagina apre una modale con i visitatori e le visualizzazioni di quella pagina divisi per provenienza (sito o app, sorgente, canale, quota, IP diversi) e il pulsante «Dettaglio visite» con le singole visite di oggi (`VisitsDetail`). `TodayQuery::page_sources()` e `GET /admin/today/page` (`type` e `id`, solo raccolta propria, sempre il giorno in corso). Stessa regola della tabella: la provenienza di un visitatore è quella della sua prima visita del giorno, anche se era su un'altra pagina, quindi le righe tornano con la tabella (somma dei visitatori e delle visualizzazioni uguale ai valori della riga). I bot hanno il canale `bot` e la loro firma al posto del sito. Il link alla pagina passa dal titolo della tabella alla modale.

### Changed
- La tabella delle pagine e la modale usano la stessa tabella derivata della prima visita del giorno (`TodayQuery::arrivals_sql()`), così non possono divergere. Nessun cambiamento nei numeri della tabella.

## [0.20.0] — 2026-11-06

Filtri del periodo uniformi in tutte le schede e in tutti i box. Nessuna tabella nuova, nessuna migrazione dello schema e nessun evento cron nuovo.

### Changed
- **Stessi pulsanti ovunque: Oggi, 7, 30 e 90 giorni** (`PeriodSwitch`, `PERIODS` ora con «Oggi»). Li usano i box di Articoli (Articoli più visti, che prima aveva Settimana e Mese, 404 e Ricerche interne), Visitatori (Pubblico, Campagne, Provenienza), le due card di Search Console della Panoramica (prima una select 7, 28, 90 e 180 giorni: 28 diventa 30, 180 sparisce, e «Oggi» è l'ultimo giorno con dati di Google, che arrivano con 2-3 giorni di ritardo), il periodo della Panoramica (select sostituita dai pulsanti, con «1 anno» e «Tutto» in fondo per non perdere le funzioni di prima) e il dettaglio di un contenuto (con «Dalla pubblicazione» in fondo). Le colonne «Settimana» e «Mese» di Articoli più visti prendono il nome del periodo scelto.
- **Rotte REST con `days`:** `audience/dimensions`, `audience/campaigns`, `notfound`, `searches`, `posts/top`, `search/pages` e `search/opportunities` accettano 1, 7, 30 e 90 (`AdminController::PERIOD_DAYS`, come già `audience/referrers`). `search/*` ha ora 30 come predefinito (era 28) e non accetta più 28 e 180; `SearchQuery::DAYS` è stata tolta.

## [0.19.0] — 2026-11-05

Analisi delle visite anomale: hash dell'IP e user agent nelle visite della raccolta propria (schema v7). **Dati personali in più:** prima del rilascio serve il sì di Maurizio; dopo l'installazione va aggiornata a mano la pagina privacy del blog (il testo suggerito è in Impostazioni > Privacy > Guida).

### Added
- **Hash dell'IP e user agent** (schema v7, colonne `ip_hash` binary(8) NULL e `ua` varchar(255) di `wp5w_hits`): HMAC-SHA256 dell'IP di `REMOTE_ADDR`, troncato a 8 byte, con una chiave derivata da `wp_salt( 'auth' )` (contesto `wp5w-ip`, mai salvata nel database: `Support\IpHash`); user agent troncato a 255 caratteri. L'IP in chiaro non si salva mai. Migrazione con un solo `ALTER TABLE` sotto il lock esistente (`Schema::migrate_hits_columns()` aggiunge ora tutte le colonne mancanti: `bot`, `ip_hash`, `ua`). Le query dell'endpoint restano 2 (3 per 404 e ricerche).
- **Conservazione di hash dell'IP e user agent:** opzione `ip_retention_days` (14 di default, da 1 a `retention_days`) nella scheda Opzioni; il passaggio orario (`Scheduler::run_hourly()` → `Admin\Privacy::purge()`) azzera le due colonne delle visite più vecchie, le righe restano.
- **Testo per l'informativa privacy** (`wp_add_privacy_policy_content`, `Admin\Privacy`).
- **Modale del referrer con le colonne Oggi, Ieri, Totale e IP diversi** (`AudienceQuery::referrer_pages()`): la sorgente si sceglie per giorno, le visite grezze di `wp5w_hits` dal loro primo giorno in poi e `referrer_daily` (con la regola dell'origine) per i giorni precedenti (`DateRange::split_at()`). Così oggi e ieri vengono dalla stessa sorgente del totale, che non può essere più basso della loro somma; sul blog 7 e 30 giorni vengono tutti dalle visite grezze (dal 14/10/2026), 90 giorni da WP Statistics fino al 13/10 e dalla raccolta propria dopo, e la modale lo dice con le date. Il referrer si confronta con `Referrers::hits_key()` (WP Statistics salva `android-app://pacchetto/`, la raccolta propria `pacchetto`). IP diversi solo sulle visite con l'hash («n.d.» se non ce ne sono, «dal <data>» nella nota). L'intestazione «X visitatori su N contenuti» viene ora dalle righe della modale e non più dalla riga del box.
- **Dettaglio delle singole visite** (pulsante «Dettaglio» su ogni riga della modale, `VisitsDetail.jsx`, `GET /admin/visits`, `Query\VisitsQuery`): orario del sito, hash dell'IP corto (8 caratteri), paese, dispositivo, browser, sistema, etichetta bot e user agent completo, al massimo 500 righe dalla più recente, più i conteggi per hash dell'IP e per user agent calcolati su tutte le visite del filtro. Il referrer vuoto vuol dire «diretto», assente «qualunque»; il parametro `ip` filtra per hash completo (16 caratteri). Solo raccolta propria.
- **Avvisi sulle visite anomale nella Panoramica** (box «Visite anomale» sotto l'andamento, `Alerts.jsx`, `GET /admin/alerts`). Il calcolo gira nel passaggio orario (`Etl\Anomalies::run()`, dopo l'aggregazione e la pulizia, in un `try` a sé) e al salvataggio delle Opzioni, e salva il risultato nell'opzione `wp5w_alerts` (non caricata in automatico): la Panoramica legge solo quella. Coppie (host del referrer, contenuto) sugli ingressi di `wp5w_hits`, con il referrer vuoto come «(diretto)». **Avviso** = picco (visitatori nelle ultime W ore ≥ MIN e ≥ K volte la mediana dei visitatori al giorno nei B giorni prima, mediana minima 1) **e** firma anomala (paesi ≥ P, oppure stessa combinazione browser + sistema ≥ Q% dei visitatori, oppure un hash dell'IP con ≥ M ingressi); in più un avviso per ogni hash dell'IP con ≥ M visite allo stesso contenuto. Il picco senza firma compare solo come nota. Regola pura in `Support\Anomaly` (PHPUnit).
- **Soglie degli avvisi nelle Opzioni** (`alert_hours` W = 24, `alert_min_visitors` MIN = 20, `alert_factor` K = 5, `alert_baseline_days` B = 28, `alert_countries` P = 10, `alert_share` Q = 90, `alert_ip_visits` M = 15), con limiti in `Settings::ALERT_LIMITS` (sanificazione e `args` della REST). Valori calibrati sulle 2.697 visite del blog dal 14/10 al 5/11/2026: scattano lo spam da aocr.org sul post 49 (5/11, 43 visitatori, 20 paesi, 100% Chrome/Windows) e il bot in accesso diretto sulla home (26-30/10 e di nuovo dal 4/11), nessun avviso né picco per LinkedIn e Facebook. Rispetto alla richiesta: mediana al posto della media (il bot di ottobre portava la media della home a ~15 e avrebbe nascosto quello di novembre), P = 10 e non 5 (google.com porta 6 paesi a un articolo con traffico organico), M = 15 e non 10 (una persona ha fatto 13 visite in 2 minuti allo stesso articolo).
- **Pulizia manuale delle visite grezze** (pulsante «Cancella le visite grezze più vecchie…» nella card «Conservazione delle visite grezze» delle Opzioni, `HitsPurge.jsx`): modale con l'anteprima di quante righe di `wp5w_hits` sono più vecchie di `retention_days` giorni (valore salvato), cancellazione solo dopo la conferma e messaggio con le righe cancellate. `GET /admin/hits/purge` (anteprima, `Admin\Privacy::old_hits()`) e `POST /admin/hits/purge` con il primo giorno conservato dell'anteprima (`before`): se nel frattempo è cambiato risponde 409 e non cancella nulla. Cancellazione a blocchi di 5.000 righe. **Nessuna pulizia automatica** e nessuna cancellazione alla disattivazione (scelta di Maurizio): `retention_days` serve solo al pulsante. Gli aggregati dei giorni cancellati restano.

### Changed
- **Box «Provenienza» allineato alla modale** (`AudienceQuery::referrers()`): stessa scelta della sorgente giorno per giorno, visite grezze di `wp5w_hits` dal loro primo giorno e `referrer_daily` (regola dell'origine) prima, quindi box e modale danno gli stessi visitatori e contenuti per ogni periodo, anche «Oggi». Il referrer di ogni riga è nella forma di `Referrers::hits_key()`: l'app di LinkedIn di WP Statistics (`android-app://com.linkedin.android/`) e quella della raccolta propria sono una sola riga. La nota del box dice le date delle due sorgenti. Sul blog (dove `wp5w_own_since` è vuota) 7 giorni vengono tutti dalla raccolta propria e 30 giorni dal 14/10 in poi (7-13/10 da WP Statistics). Verificato in wp-env sul dump del blog: aocr.org dà 52, 53, 54 e 54 visitatori a 1, 7, 30 e 90 giorni, uguali nel box e nella modale.

## [0.18.0] — 2026-11-05

Filtro del periodo e modale dei contenuti nel box «Provenienza» della scheda Visitatori. Nessuna tabella nuova, nessuna migrazione dello schema e nessun evento cron nuovo.

### Added
- **Periodo del box «Provenienza»:** Oggi, 7 giorni (predefinito, come prima), 30 giorni e 90 giorni, con il selettore degli altri box (`PeriodSwitch` accetta ora la prop facoltativa `periods`). Il box carica da sé da `GET /admin/audience/referrers?days=1|7|30|90` (componente `Referrers.jsx`).
- **«Oggi» in tempo reale:** con `days=1` siti e contenuti si leggono da `wp5w_hits` (sempre raccolta propria, come la scheda «Oggi»: nessuna eccezione alla regola dell'origine), con la stessa SELECT con cui `OwnSource` scrive `referrer_daily`; dopo l'aggregazione oraria i numeri coincidono con le righe `own` di oggi. Gli altri periodi leggono `referrer_daily` con la regola dell'origine, quindi oggi vi è parziale (raccolta propria) o assente (WP Statistics).
- **Modale dei contenuti raggiunti da un sito** (clic sul sito, `ReferrerModal.jsx`, `GET /admin/audience/referrer?referrer=...&days=...`): titolo con link e visitatori entrati da quel sito per contenuto, dal più visitato, nello stesso periodo del box (al massimo 100 righe). Il referrer è un parametro e non un pezzo del percorso, perché può essere `android-app://pacchetto/`. Il conteggio sono i visitatori (un visitatore per contenuto e per giorno, come `referrer_daily`): le visualizzazioni per sito di provenienza non vengono salvate. La somma delle righe è il numero della tabella dei siti.

### Changed
- `GET /admin/audience` non restituisce più la chiave `referrers` (il box ha la sua rotta); `AudienceQuery::referrers()` è pubblico e prende i giorni.

## [0.17.0] — 2026-10-28

Media di 7 giorni e barre orarie nella scheda «Oggi», log di accesso in tutti i box del Confronto, visitatori senza JavaScript nella Panoramica. Nessuna tabella nuova, nessuna migrazione dello schema e nessun evento cron nuovo. **Dopo l'aggiornamento:** `wp 5w log-import` per scrivere il dettaglio per contenuto dei log sui giorni già importati (gli archivi già ruotati restano senza, e il Confronto li mostra con «–»).

### Added
- **Media degli ultimi 7 giorni nell'andamento orario di «Oggi»:** chiave `hourly.avg7` di `GET /admin/today` (cumulati medi ora per ora, due decimali), sugli stessi giorni del KPI `avg7`, quindi il valore delle 23 è la sua giornata intera; `null` senza nessun giorno intero.
- **Barre orarie sovrapposte alle linee cumulate** (`HourlyChart`): oggi, ieri e media 7 giorni, su un secondo asse a destra; i valori di ogni ora sono le differenze tra due ore consecutive, calcolate nel frontend. Per i visitatori sono i nuovi visitatori dell'ora (prima visita del giorno).
- **Dettaglio per contenuto dei log** (`AccessLogSource`): per l'origine `log` (mai `logbot`) scrive anche `object_daily` (visualizzazioni e visitatori per contenuto) ed `entry_daily` (ingressi per contenuto e canale), solo per la home e i contenuti singoli (`url_to_postid()` con una cache per percorso, ID come `Tracker::current_object()`); archivi, ricerche e pagine successive si saltano.
- **Log negli «Ingressi diretti sulla home» e nei «Contenuti con la differenza più grande»** della scheda Stato, sempre in ordine raccolta propria, WP Statistics, Independent Analytics, log. Il log conta solo i giorni con il dettaglio per contenuto ed è confrontato con WP Statistics sugli stessi giorni; nei contenuti non entra né nella soglia né nella classifica e vale «–» per i tipi che non sa riconoscere.
- **Visitatori senza JavaScript nella Panoramica:** riga sotto i canali (chiave `no_js` di `GET /admin/overview`) con i visitatori `senza-js` dei log e i giorni del periodo coperti dai log, fuori dalle quote dei canali. È una nuova eccezione alla regola dell'origine (`OverviewQuery::no_js()`).

### Changed
- **Differenze compatte nella scheda Stato:** negli ingressi diretti, nei canali e nei contenuti la differenza rispetto a WP Statistics è un badge accanto al numero (verde entro la soglia, rosso oltre) al posto delle righe e colonne «Differenza»; la colonna «Differenza assoluta» dei contenuti non c'è più (resta l'ordinamento). Il badge del log ha un tooltip con la sua base (WP Statistics sui soli giorni dei log, chiavi `wps_log` e `wps_log_views`), che può differire dalla colonna WP Statistics della stessa riga.

### Fixed
- **Differenza del log nei canali:** era calcolata contro WP Statistics su tutti i giorni del Confronto, anche quelli non coperti dai log; ora sugli stessi giorni dei log.
- **Ingresso e referrer dei log:** venivano dalla prima pagina letta, ma `glob()` elenca prima l'archivio più recente; ora vengono dalla pagina più vecchia del giorno.

## [0.16.0] — 2026-10-27

Scheda «Oggi» con aggiornamento automatico e andamento orario. Nessuna tabella nuova, nessuna migrazione dello schema e nessun evento cron nuovo.

### Added
- **Aggiornamento automatico della scheda «Oggi»:** si ricarica da sola ogni minuto, solo mentre la scheda del browser è visibile (al ritorno si ricarica subito); un errore non cancella gli ultimi dati. La logica è nell'hook `hooks/usePolledApi.js`, la stessa di «Online adesso» (che per ora ha la sua copia).
- **Andamento orario di oggi e ieri** (`HourlyChart`, chiave `hourly` di `GET /admin/today`): a ogni ora il totale cumulato dall'inizio della giornata, per visitatori (contati nell'ora della prima visita del giorno) e visualizzazioni; oggi si ferma all'ora in corso. Le visualizzazioni sono tratteggiate e nascoste all'inizio, come nel grafico della Panoramica. `TodayWindow::cumulate()` è pura e coperta da PHPUnit; `verify.php` sezione 17 controlla le serie e che l'ultimo valore sia il KPI.

### Fixed
- **Siti con fuso a scostamento fisso** (UTC o «+02:00»): `DateTimeZone::getTransitions()` restituisce `false` e `LocalTime::shift_sql()` andava in `TypeError`. Il nuovo `LocalTime::transitions()` ricade su un solo scostamento ed è usato da `TodayQuery` e da `IndependentAnalyticsSource` (che aveva la stessa chiamata senza controllo, quindi l'import di Independent Analytics si fermava su questi siti). Coperto da PHPUnit.

## [0.15.0] — 2026-10-27

Nuova scheda «Oggi» e nuovo ordine degli strumenti nel Confronto. Nessuna tabella nuova, nessuna migrazione dello schema e nessun evento cron nuovo.

### Added
- **Scheda «Oggi»** (`?tab=today`, `TodayPage`): visitatori e visualizzazioni di oggi con il confronto con ieri e con le medie degli ultimi 7 e 30 giorni (`TodayKpi`), alla stessa ora del giorno e con, in piccolo, il totale della giornata intera; sotto, le pagine viste oggi con visualizzazioni, visitatori e le colonne Diretto, Motori di ricerca, Bot e Altri canali (totale = somma delle quattro). Ogni visualizzazione prende il canale con cui il visitatore è arrivato oggi (la prima visita del giorno), con la stessa regola della dimensione `channel` di `OwnSource` (`bot` prima di `ai`, e `ai` prima del canale di WP Statistics).
- **`Query\TodayQuery`** (`GET /admin/today`): legge solo `wp5w_hits`, come `OnlineQuery`, quindi non è una nuova eccezione alla regola dell'origine. L'ora locale si ricava da `ts` con le transizioni del fuso (`LocalTime::shift_sql()`), compresi i fusi a scostamento fisso (UTC, «+02:00»), per i quali `getTransitions()` restituisce `false`.
- **`Support\TodayWindow`** (classe pura, coperta da PHPUnit): i giorni delle medie escludono sempre il primo giorno di raccolta, che è parziale; con meno storico del richiesto la media è su meno giorni e la scheda lo dice.
- `OnlineQuery::describe()`: titolo e link di un contenuto, estratti da `content()` e usati anche da `TodayQuery`. `verify.php` sezione 17 (la pulizia finale diventa la 18).

### Changed
- **Confronto della scheda Stato:** gli strumenti compaiono nell'ordine raccolta propria, WP Statistics, Independent Analytics e log in riquadri, grafico, tabella giornaliera, ingressi sulla home, canali e contenuti; lo stesso ordine vale per il box «Sorgenti» (poi Rank Math), ordinato lato client senza cambiare `GET /admin/status`. La differenza resta sempre rispetto a WP Statistics e `CompareQuery` non cambia. `TrendChart` mostra le serie nell'ordine di `keys` quando viene passato (la Panoramica passa `TOOL_KEYS` e non cambia).

## [0.14.0] — 2026-10-26

Tracker con `fetch`, canale «bot», grafico dei tre strumenti nella Panoramica e log di accesso del server come quarto termine del Confronto. Nessuna tabella nuova, nessuna migrazione dello schema (le nuove origini `log` e `logbot` stanno nella colonna `origin`, già `varchar(8)`) e nessun evento cron nuovo: i log si leggono dentro l'ETL delle 4:00.

### Added
- **Log di accesso del server** (`AccessLogSource`, origini `log` e `logbot`): legge gli archivi `.tar.gz[.N]` che il server ruota ogni notte (opzione `log_glob`, vuota = spenta; `log_excluded_paths` per i prefissi da ignorare, per esempio un'altra applicazione sullo stesso dominio) e scrive `site_daily` e `dim_daily` (dimensioni `channel` e, solo per `logbot`, `bot`). Due origini perché i bot sono centinaia di visitatori al giorno contro un centinaio di persone: `log` conta i client che hanno dato una prova di essere browser (POST a un tracker o risorse del sito scaricate) senza gli amministratori; `logbot` le firme dei bot e i client senza nessuna prova (`senza-js`). Non si salvano IP né user agent (il visitatore del giorno è un hash in memoria) e si scrivono solo i giorni interamente coperti dai log (`Support\LogCoverage`). Classi pure nuove: `Support\TarGz`, `Support\AccessLog` e `Support\LogCoverage`, più `Channels::ai()` (la regola di `ai_sql()` in PHP).
- **Confronto con i log:** colonna «Log del server (browser)» nei riquadri, nel grafico, nella tabella giornaliera e nei canali, e un elenco dei bot visti dai log. Compare solo con i log attivi e con dati; `Comparison::plan()` non cambia, quindi un buco nei log non toglie giorni al confronto tra gli altri strumenti.
- **Opzioni:** box «Log di accesso del server» (percorso dei file e percorsi da ignorare). **WP-CLI:** `wp 5w log-import` rilegge tutti gli archivi, con uno stato suo (`wp5w_log_state`) che non tocca quello dell'ETL generale.
- **Panoramica:** il grafico mostra una linea per ogni strumento di statistiche (WP Statistics, raccolta propria, Independent Analytics), con le visualizzazioni tratteggiate e nascoste all'inizio (`OverviewQuery::tools()`, chiave `tools`). Un giorno in cui uno strumento non c'era ancora resta senza punto, non a zero (`Series::fill()` accetta i campi `$nullable`).
- **Canale «bot»:** le visite con l'etichetta di `BotFilter::label()` vanno nel canale `bot`, con la precedenza su `ai`, in `entry_daily` e nella dimensione `channel` di `dim_daily` (non in `referrer_daily`, che mescolerebbe bot e persone). Lo storico si ricalcola con `wp 5w etl --from=<primo giorno di wp5w_hits>`.

### Changed
- **Tracker:** invia con `fetch` e `keepalive` e usa `sendBeacon` solo se manca `fetch`. I browser automatici bloccano i beacon: dal log del 25/10/2026 risultavano circa 135 IP su 163 contati da WP Statistics ma mai dalla raccolta propria. Resta sotto il limite di 1.536 byte. Dopo l'aggiornamento serve `litespeed-purge all`, perché lo script è nelle pagine in cache.
- Il Confronto ha una spiegazione in più sui browser automatici e sulle differenze di raccolta tra gli strumenti.

## [0.13.0] — 2026-10-22

Independent Analytics come terza origine del Confronto e nuova scheda «Aggiornamenti». Nessuna tabella nuova e nessuna migrazione dello schema (`origin` è già `varchar(8)` nella chiave primaria); nessun evento cron nuovo.

### Added
- **`IndependentAnalyticsSource`** (origine `ia`): legge le tabelle `independent_analytics_*` (versione da `IAWP_VERSION`) e scrive solo righe `ia` di `site_daily`, `object_daily`, `entry_daily` e della dimensione `channel` di `dim_daily`. Le righe `ia` non sono selezionate da `Origin::where()`: solo il Confronto le legge. Il giorno del sito si calcola in SQL (`Support\LocalTime::shift_sql()`, transizioni di `wp_timezone()`, ora legale compresa); tipo e ID dei contenuti riproducono `Tracker::current_object()`; il canale viene dal tipo di referrer (`Channels::from_iawp()`) e da `Channels::ai_sql()`.
- **Confronto a tre origini** nella scheda Stato: con Independent Analytics attivo e con righe `ia` compaiono le sue colonne e la differenza rispetto a WP Statistics (giorni, totali, ingressi diretti sulla home, canali, contenuti). La finestra usa solo i giorni completi coperti da tutte le origini (nuovi motivi di esclusione `ia_partial` e `no_ia`). Senza dati di IA la risposta è quella a due origini. Chiavi JSON solo aggiuntive: `ia_available`, `ia`, `diff_ia` e simili.
- **Scheda «Aggiornamenti»** (`UpdatesPage`) con tutti i pulsanti che aggiornano i dati e la spiegazione di cosa importano: «Dati di traffico» (`EtlCard`), «Search Console da Google» (`GscImportCard`, il pulsante «Importa da Search Console» con i giorni mancanti e l'ultimo import), «Search Console da Rank Math» (`RankMathCard`) e «Versione del plugin» (`UpdatesCard`).
- `Support\LocalTime`, `Channels::from_iawp()`, `.wp5w-table-scroll` (le tabelle larghe del Confronto scorrono in orizzontale), `scripts/gsc-sync.ps1` (scarica da Search Console gli ultimi giorni e li importa sul blog; si lancia a mano o si pianifica con `-Register`), `independent-analytics` in `.wp-env.json`, e `verify.php` sezione 15 (la pulizia finale diventa la 16).

### Changed
- Il pulsante di import da Search Console e il box Rank Math lasciano la scheda Opzioni (resta il collegamento a Google); il box «Import» e il box degli aggiornamenti lasciano la scheda Stato. Il link «Verifica aggiornamenti» nella riga del plugin porta alla scheda Aggiornamenti.
- `Comparison::plan()` accetta in coda `$ia_first_day` e `$ia_days`; `Comparison::top_differences()` accetta la chiave facoltativa `ia`.

### Fixed
- `CompareQuery::top()` sommava a WP Statistics qualunque origine diversa da `own`: ora ignora le origini che non sono nel confronto.

## [0.12.0] — 2026-10-17

Collegamento OAuth a Search Console dalla scheda Opzioni e due import separati. Nessuna tabella nuova e nessuna migrazione dello schema; nessun evento cron nuovo (l'import notturno gira dentro `wp5w_etl_daily`).

### Added
- **Collegamento a Google Search Console** (`Gsc\Client`, `Gsc\OAuthHandler`): ogni sito usa il proprio client OAuth «Applicazione web» (guida passo per passo in Opzioni), scambio e rinnovo dei token con `wp_remote_*` e senza librerie, `state` anti-CSRF per utente, ritorno da Google su `admin-post.php`, scope `webmasters.readonly`, revoca dal pulsante «Scollega Google». Client secret e refresh token cifrati con `sodium_crypto_secretbox` (`Support\Secret`, chiave dalle salt) nell'opzione `wp5w_gsc` senza autoload.
- **«Importa da Search Console»** (`Etl\GscApiImport`): scarica solo i giorni dei 16 mesi che non hanno righe di origine `api`, a lotti di 30 giorni con una richiesta per lotto, e li scrive con `GscFileImport::replace_day()` (sostituisce le righe di Rank Math di quel giorno). I giorni per cui l'API risponde senza righe si ricordano in `wp5w_gsc_empty_days`. Con una proprietà di dominio filtra le pagine dell'host del sito. Importa anche ogni notte dopo l'ETL (al massimo 20 secondi).
- **«Importa da Rank Math»** separato, con il proprio stato (`wp5w_rankmath_state`): non cambia `wp5w_etl_state`, da cui legge il Confronto.
- Rotte REST `GET /admin/gsc`, `POST /admin/gsc/credentials`, `/site`, `/disconnect`, `/import`, `GET /admin/rankmath` e `POST /admin/rankmath/import` (tutte `manage_options`; il secret non si restituisce mai).
- `Support\GscDays` (finestra di 16 mesi, giorni mancanti, lotti, percorso relativo come lo scriveva `gsc-backfill.py`, filtro degli host, scelta della proprietà) con `GscDaysTest`; `verify.php` sezione 14 con Google simulato (la pulizia finale diventa la 15).

### Changed
- `Importer::LOCK` è pubblico e lo rispetta anche l'import da Search Console (stesse righe di `gsc_daily`); `Importer` accetta un'opzione di stato (predefinita `wp5w_etl_state`) e `last_state()` un'opzione.
- `GscFileImport::replace_day()` è pubblico (lo usano i due import).
- `uninstall.php` toglie sempre `wp5w_gsc` (segreti) e, con `WP5W_DELETE_DATA`, `wp5w_gsc_state`, `wp5w_gsc_empty_days` e `wp5w_rankmath_state`.
- Per eseguire `GscDaysTest` serve l'estensione sodium (in locale `php -d extension=sodium vendor/bin/phpunit`).

## [0.11.0] — 2026-10-15

Iterazione extra 1: tracciamento completo, quattro box del pubblico e aggiornamenti dall'admin (specifica in [docs/fasi/fase-extra1.md](docs/fasi/fase-extra1.md)). Lo schema passa alla **versione 6**, con una sola colonna nuova (`bot`) in `wp5w_hits`; nessuna tabella, opzione o evento cron nuovo, quindi `uninstall.php` e `Deactivator` non cambiano.

### Added
- **Colonna `bot` in `wp5w_hits`** (`varchar(20) NOT NULL DEFAULT ''`, dopo `os`, senza indice) con l'etichetta della visita: `ua-corto`, la firma del bot dichiarato, `webdriver` oppure vuota. Migrazione esplicita e idempotente (`Schema::migrate_hits_columns()`, un solo `ALTER TABLE` sotto il lock `wp5w_schema_upgrade`); le righe esistenti ricevono `bot = ''`.
- **`BotFilter::label()`** con le costanti `LABEL_SHORT` e `LABEL_WEBDRIVER`: tra più firme vince la più lunga (`bot` corrisponde anche a GPTBot, ClaudeBot e PetalBot), a parità la prima dell'elenco.
- **Il tracker segnala `navigator.webdriver`** con il parametro `w=1` (solo se esattamente `'1'` lato server) invece di scartare la visita.
- **Box «Aggiornamenti»** nella scheda Stato (`UpdatesCard`) con `GET /wp5w/v1/admin/update`, `POST /admin/update/check` (`manage_options`) e `POST /admin/update/install` (`update_plugins`, `409` senza aggiornamenti), e link «Verifica aggiornamenti» nella riga del plugin verso `admin.php?page=wp5w&tab=status`. Il link «Check for updates» di plugin-update-checker si nasconde.
- `verify.php`: migrazione da v5 a v6 (lock, un solo `ALTER`, idempotenza), installazione senza `wp5w_hits` con le stesse definizioni, etichette e query delle visite segnalate, aggregati con le visite segnalate e nuova sezione 13 «Iterazione 0.11.0» (la pulizia finale diventa la 14); `BotFilterTest` con `label()`.

### Changed
- **Bot e browser automatici non si scartano più:** le visite entrano in `wp5w_hits`, negli aggregati `own`, in «Online adesso», `wp5w_notfound_daily` e `wp5w_search_daily`. Il motivo di scarto `bot` non si scrive più (resta nei dati storici). Gli altri scarti (`dnt`, `signature`, `ip`, `user`, `rate`) e le query dell'endpoint (2 per una visita normale o segnalata, 3 per 404 e ricerche) non cambiano. La raccolta propria può ora contare più di WP Statistics nei giorni in cui crawler dichiarati eseguono JavaScript.
- `BotFilter::is_bot()` è eliminato (nessun codice lo usa più).
- Il box «Pubblico» diventa quattro box affiancati («Pubblico (paesi)», «Dispositivi», «Browser», «Sistemi operativi») con un solo selettore del periodo e una sola chiamata a `dimensions` per cambio; classe `.wp5w-columns--4` (4, 2 e 1 colonne).
- Il testo d'aiuto del Confronto non dice più che la raccolta propria esclude i bot.
- `Schema::DB_VERSION` passa a `6`. Il tracker passa da 706 a 716 byte (limite 1.536).
- `GET /admin/status` non restituisce più `version` e `updates` (li leggeva solo la riga in fondo alla scheda Stato, sostituita dal box «Aggiornamenti»).

## [0.10.0] — 2026-10-15

Fase 4 della [roadmap](docs/roadmap-sostituzione-wp-statistics.md): canali, tempo reale e dati operativi (specifica in [docs/fasi/fase-4.md](docs/fasi/fase-4.md)). Lo schema passa alla **versione 5**, con due tabelle nuove e nessuna migrazione delle chiavi; nessun evento cron nuovo.

### Added
- **Canale «ai» (Assistenti AI)** per ChatGPT, Perplexity, Gemini, Copilot, Claude, DeepSeek, Mistral, Grok e Meta AI (elenco `Channels::AI`). Lo producono `OwnSource` e `WpStatisticsSource` in aggregazione (`entry_daily`, `referrer_daily` e `dim_daily`) con lo stesso frammento SQL `Channels::ai_sql()`, che guarda host del referrer (anche `android-app://pacchetto/`), `utm_source` (solo raccolta propria) e `source_name` (solo WP Statistics). `wp5w_hits`, `Channels::classify()` e l'elenco dei motori di ricerca non cambiano; le somme dei visitatori restano identiche.
- **Etichette dei referrer delle app** con `Support\Referrers` (`android-app://com.linkedin.android/` e `com.linkedin.android` diventano «LinkedIn (app)»): solo presentazione, i dati non cambiano.
- **Campagne UTM:** dimensioni `utm_campaign`, `utm_source` e `utm_medium` in `dim_daily` (solo righe `own`, senza `(n/d)`) e box «Campagne» nella scheda Visitatori, con la rotta `GET /wp5w/v1/admin/audience/campaigns`.
- **«Online adesso»** in cima alla scheda Visitatori (`GET /wp5w/v1/admin/online`): visitatori distinti degli ultimi 5 minuti sul contenuto dell'ultima visita, aggiornato ogni 30 secondi solo mentre la scheda del browser è visibile. La risposta non contiene identificativi.
- **Pagine non trovate** e **Ricerche interne** nella scheda Articoli (rotte `GET /wp5w/v1/admin/notfound` e `/admin/searches`), alimentate dalle nuove tabelle `wp5w_notfound_daily` e `wp5w_search_daily` (solo aggregati giornalieri, senza visitatore né orario per le ricerche). Il tracker invia termine e numero di risultati (`q`, `n`, non firmati) e li decide `Support\SearchTerm` nell'endpoint: normalizzazione, `(filtrato)` per email e numeri lunghi, solo la prima pagina dei risultati.
- **Visite nell'admin:** colonna ordinabile «Visite (30 g)» in Articoli e Pagine, nodo «5W: N visite (30 g)» nella barra di amministrazione (`Admin\PostViews`) e modale di dettaglio aperto da `admin.php?page=wp5w&tab=posts&detail=<ID>`.
- `Support\ObjectType` e test `ReferrersTest`, `SearchTermTest`, `ObjectTypeTest` e nuovi casi di `ChannelsTest`.
- `verify.php`: nuova sezione 12 «Fase 4» (la pulizia finale diventa la 13), migrazione da v4 a v5 e controlli aggiornati; il seed aggiunge 6 visitatori da assistenti AI e app.

### Changed
- `Schema::DB_VERSION` passa a `5`. Il tracker passa da 669 a 706 byte (limite 1.536).
- Nel Confronto un canale non assegnato è una sola riga (prima `(n/d)` di WP Statistics e `unassigned` della raccolta propria erano due), con etichette italiane (compresa «Assistenti AI»); soglia e minimo di visualizzazioni arrivano dalla risposta e le frasi usano `sprintf()` e `_n()`.
- `CompareQuery` usa `ObjectType::is_post()` (titolo e link solo per `post`, `page`, `home` e `post_type_*` con ID maggiore di zero) e il suo `phpcs:disable` è ristretto a quello delle altre classi `Query`.
- Ordine deterministico a parità di visitatori nei referrer del dettaglio (`PostsQuery`) e a parità di click e impression nelle query (`SearchQuery`).
- La regola dell'origine ha ora due eccezioni documentate: `CompareQuery` e `AudienceQuery::campaigns()` (solo `utm_*`).
- Le 404 salvano l'URI codificato (`%XX`) come lo invia il browser, con soli caratteri di un percorso RFC 3986 (prima `sanitize_text_field()` toglieva gli ottetti e URI diversi si fondevano); `wp5w_hits.uri` non cambia. Il termine di ricerca arriva a `SearchTerm::store()` senza `sanitize_text_field()` (`50%ab` e `<div>` non si perdono). La tabella «Provenienza» mostra le etichette italiane dei canali.

## [0.9.0] — 2026-10-14

Fase 3 della [roadmap](docs/roadmap-sostituzione-wp-statistics.md): paese, dispositivo, browser e sistema operativo (specifica in [docs/fasi/fase-3.md](docs/fasi/fase-3.md)). Lo schema resta alla versione 4 e non ci sono tabelle nuove: le colonne `country`, `device`, `browser` e `os` di `wp5w_hits` esistono dalla 0.7.0.

### Added
- **Paese delle visite proprie** con il database DB-IP Lite Country (`maxmind-db/reader` `^1.14`, senza prefisso: WP Statistics usa una copia con il prefisso `WP_Statistics\Dependencies`, quindi non c'è conflitto). Il paese si calcola nell'endpoint dopo l'ultimo scarto, senza nessuna query in più; l'IP non si salva.
- **`Geo\CountryDatabase`:** scarica `dbip-country-lite.mmdb` in `uploads/wp5w/` (con `.htaccess` e `index.php`) con un evento giornaliero `wp5w_geo_update`, che non fa richieste di rete se il file è del mese corrente. Prova il mese corrente e poi il precedente; solo lo stato HTTP 404 vale «non ancora pubblicato». Controlla gzip (CRC e ISIZE), dimensione, metadati e una ricerca di prova prima di sostituire il file con `rename()`; usa solo funzioni PHP e WordPress (sul blog `exec()` è disabilitato). Stato nell'opzione `wp5w_geo`.
- **Dispositivo, browser e sistema operativo** con la classe pura `Support\UserAgent` (regole essenziali, nomi di device-detector come in WP Statistics: `smartphone`, `Mac`, `GNU/Linux`, `Chrome Mobile`...). Lo user agent non si salva.
- **Aggregazione:** `OwnSource` scrive in `dim_daily` le dimensioni `country`, `device`, `browser` e `platform` (il sistema operativo) con la prima visita del giorno di ogni visitatore; il valore sconosciuto è `(n/d)`.
- **Box «Pubblico»** nella scheda Visitatori (paesi, dispositivi, browser e sistemi operativi degli ultimi 7, 30 o 90 giorni, al massimo 10 valori più «Altri») e rotta `GET /wp5w/v1/admin/audience/dimensions`.
- **Card «Database dei paesi»** nella scheda Stato e attribuzione «IP Geolocation by DB-IP» (CC BY 4.0) in fondo alla pagina.
- `Support\GeoDb` e `Support\Dimensions` (classi pure) con `UserAgentTest` (31 user agent reali), `GeoDbTest` e `DimensionsTest`.
- `verify.php`: voce `pubblico` nell'istantanea e nuova sezione 11 (box, download reale, guasti simulati, lock, database assente, visite con paese e user agent, nessuna query in più, privacy, aggregazione); la pulizia finale diventa la 12.

### Changed
- La disattivazione toglie anche l'evento `wp5w_geo_update`; la disinstallazione cancella sempre l'evento, l'opzione `wp5w_geo` e la cartella `uploads/wp5w/`.
- Lo zip esclude da `vendor/maxmind-db/reader` i sorgenti C (`ext/`), la documentazione e i file di tooling, e tiene `src/`, `autoload.php`, `composer.json` e `LICENSE`.

### Fixed
- **`Support\Origin::where()`:** con la forma `( origin = 'wps' AND day < X ) OR ( origin = 'own' AND day >= X )` l'ottimizzatore di MariaDB (10.11 del blog e 12.3 di wp-env) scartava le righe `own` delle tabelle con chiave primaria composta (`dim_daily`...) quando il periodo comprendeva la data di passaggio. Ora la condizione è `origin = IF( day < X, 'wps', 'own' )`, equivalente e corretta. Con `wp5w_own_since` vuota nulla cambia (la regola resta `origin = 'wps'`).

## [0.8.0] — 2026-10-14

Fase 2 della [roadmap](docs/roadmap-sostituzione-wp-statistics.md): confronto in parallelo con WP Statistics, senza cambiare nessun numero delle altre schede (specifica in [docs/fasi/fase-2.md](docs/fasi/fase-2.md)). Nessuna tabella, opzione o cron nuovi: lo schema resta alla versione 4.

### Added
- **Sezione «Confronto»** in cima alla scheda Stato, con tre card: confronto per giorno (visitatori e visualizzazioni delle due origini, differenza percentuale, righe oltre la soglia del 15% evidenziate, totali e visualizzazioni per visitatore), «Dove nasce la differenza» (ingressi diretti sulla home, canali, scarti della raccolta propria con la quota sulle richieste) e «Contenuti con la differenza più grande» (almeno 10 visualizzazioni, ordinati per differenza assoluta).
- **Rotta** `GET /wp5w/v1/admin/compare` (solo amministratori, senza parametri, nessuna scrittura): la finestra la calcola il server e comprende solo giorni completi con entrambe le origini; gli altri sono elencati con il motivo (`partial`, `today`, `etl_pending`, `no_wps`, `no_own`).
- `Support\Comparison` (finestra, soglia, quote degli scarti, classifica) con `ComparisonTest`, e `Query\CompareQuery`, l'unica classe di `src/Query/` che legge le due origini senza `Origin::where()`.
- `verify.php`: nuova sezione 10 «Confronto» (la pulizia finale diventa la 11).

## [0.7.0] — 2026-10-14

Fase 1 della [roadmap](docs/roadmap-sostituzione-wp-statistics.md): raccolta propria delle visite, in parallelo a WP Statistics e senza cambiare nessun numero dell'interfaccia (specifica in [docs/fasi/fase-1.md](docs/fasi/fase-1.md)).

### Added
- **Tracker** `build/tracker/tracker.js` (sotto 1,5 KB, senza dipendenze, senza cookie né `localStorage`): legge il blocco JSON `#wp5w-hit` stampato in `wp_footer` e invia la visita con `sendBeacon` (ripiego `fetch` con `keepalive`). Non parte con `navigator.webdriver`; con Do Not Track (opzione attiva) invia solo `dnt=1`.
- **Endpoint pubblico** `POST /wp5w/v1/hit`, sempre `204`: scarta bot, DNT, firma errata, IP esclusi, utenti collegati (letti dal cookie di login, perché dalle pagine in cache non c'è un nonce) e oltre 30 visite al minuto per visitatore. Per una visita registrata fa una `SELECT` e una `INSERT`.
- **Privacy:** nessun IP né user agent salvati; il visitatore è un hash `md5( ip . user_agent . chiave_del_giorno )` e la chiave (`wp5w_daily_salt`) si rigenera alla prima visita del giorno, sovrascrivendo la precedente; il passaggio orario la cancella se è di un giorno passato e la disattivazione o la disinstallazione la tolgono sempre.
- **Tabelle** `wp5w_hits` (visite grezze) e `wp5w_discards` (scarti per giorno e motivo: `bot`, `user`, `dnt`, `rate`, `signature`, `ip`).
- **Aggregazione** `Sources\OwnSource`: scrive righe `origin = 'own'` nelle cinque tabelle aggregate, con l'ETL notturno e con un passaggio orario (`wp5w_own_hourly`, ieri e oggi, lock proprio, senza toccare «Ultimo import»).
- **Scheda Opzioni** (`/admin/settings`): raccolta propria, utenti collegati da escludere, IP esclusi (anche CIDR), Do Not Track, conservazione delle visite grezze (salvata ma non ancora applicata) e data di passaggio `wp5w_own_since`. La modifica di raccolta o DNT svuota la cache di LiteSpeed.
- Classi pure con test PHPUnit: `Support\Origin`, `BotFilter`, `Channels`, `Visit`.

### Changed
- **Schema alla versione 4:** colonna `origin` (`wps` o `own`, ultima colonna della chiave primaria) nelle cinque tabelle aggregate; migrazione con `ALTER TABLE` esplicito e idempotente sotto un lock MySQL (`dbDelta` non cambia le chiavi primarie).
- **Regola dell'origine:** tutte le interrogazioni in `src/Query/` leggono le righe `wps`, e `own` solo dal giorno di `wp5w_own_since`; finché è vuota i numeri sono quelli di prima. La scheda Stato mostra la copertura con la stessa regola.
- L'ETL di WP Statistics scrive e cancella solo righe `wps`.
- Panoramica: i canali con gli stessi visitatori si ordinano per nome, così l'ordine è stabile.
- `verify.php` copre schema, migrazione da v3, visite simulate, aggregazione, non regressione e opzioni.

## [0.6.0] — 2026-10-14

### Added
- **Indicatore di trend** da -100 a +100: ultime 4 settimane complete contro le 4 precedenti, ponderato su visitatori (50%), visibilità su Google (25%: pagine con impression per il sito, query con impression per un contenuto) e posizione media (25%).
  - Ogni variazione è compressa con tanh, così un picco isolato non domina; le componenti senza dati si escludono e i pesi si ridistribuiscono.
  - Oltre ±10 è «in miglioramento» o «in calo», altrimenti «stabile»; «n.d.» sotto i 20 visitatori in entrambi i periodi, «nuovo» per i contenuti pubblicati da meno di 8 settimane.
  - Panoramica: card del trend del sito con le tre componenti e i periodi confrontati. Colonna «Trend» nella classifica dei contenuti e nelle tabelle della scheda Articoli, con il dettaglio nel tooltip.

## [0.5.0] — 2026-10-14

### Changed
- Eliminata la scheda Search Console (rotta `/admin/search`): KPI e andamento di Google sono già nella Panoramica, le query recenti nella scheda Visitatori.
- Panoramica: «Quasi in prima pagina» e «In alto ma poco cliccate» diventano un'unica tabella «Opportunità su Google» a riga intera, riducibile, con il tipo evidenziato da etichetta e bordo colorati.
- Panoramica: opportunità e pagine su Google hanno un proprio selettore del periodo (ultimi 7, 28, 90 o 180 giorni disponibili in Search Console) e mostrano le date effettive; rotte `/admin/search/opportunities` e `/admin/search/pages` al posto di `/admin/search/content`.
- Visitatori: il grafico degli ultimi 6 mesi mostra i totali di visitatori e visualizzazioni a barre e le medie al giorno a linee su un secondo asse.

## [0.4.0] — 2026-10-14

### Added
- Toggle per ridurre i box a riga intera di tutte le schede; lo stato resta memorizzato nel browser.
- Keyword degli ultimi 7 giorni: variazione dei click rispetto ai 7 giorni precedenti e numero di pagine, come nella tabella Query.

### Changed
- Visitatori: «Ultimi 6 mesi» è raggruppato per mese (totali e medie al giorno) invece che per giorno della settimana; le tabelle dei 7 giorni e dei mesi mostrano il più recente in alto.
- Visitatori: provenienza e keyword occupano tutta la riga; la provenienza separa sorgente e canale.
- Le opportunità («Quasi in prima pagina», «In alto ma poco cliccate») e le pagine su Google passano dalla scheda Search Console alla Panoramica, con il periodo della Panoramica (nuova rotta `/admin/search/content`).
- Tabelle e grafici a barre più compatti.

## [0.3.0] — 2026-10-14

### Added
- Panoramica: nella classifica «Contenuti più visti», filtro per tipo (tutti, articoli, pagine, allegati) e numero di righe (20, 50, 100).
- Scheda **Search Console**:
  - KPI con confronto (solo se il periodo precedente ha dati) e andamento;
  - query con filtro di testo e variazione dei click;
  - pagine, che aprono il dettaglio;
  - opportunità: «quasi in prima pagina» e «in alto ma poco cliccate».
- Scheda **Visitatori**: visitatori e visualizzazioni per giorno della settimana (ultimi 7 giorni e ultimi 6 mesi, con medie), siti di provenienza degli ultimi 7 giorni e keyword degli ultimi 7 giorni disponibili.
- Recupero dello storico di Search Console: `scripts/gsc-backfill.py` scarica giorno, pagina e query dall'API e `wp 5w gsc-import` li importa.

### Changed
- Schema del database alla versione 3: `wp5w_gsc_daily.origin` (`rankmath` o `api`). I giorni importati dall'API, più completi, non vengono più toccati dall'ETL di Rank Math.
- L'ETL di Rank Math sostituisce solo i giorni presenti nella sorgente, quindi i giorni recuperati non vengono più cancellati.
- Le pagine GSC si collegano ai contenuti in PHP: il JOIN tra tabelle con collation diverse falliva.

## [0.2.0] — 2026-10-14

### Added
- Scheda **Articoli**: ultimi 10 articoli pubblicati (settimana e totale dalla pubblicazione) e 10 più visti nella settimana o nel mese, ciascuno con il grafico delle visite giornaliere degli ultimi 7 giorni.
- **Dettaglio di un contenuto in un modale** (dalla scheda Articoli e dalla classifica della Panoramica), con periodo selezionabile, KPI, andamento, ricerche su Google (query, click, impression, CTR, posizione), canali di ingresso e siti di provenienza.
- Visitatori unici per contenuto e giorno (`wp5w_object_daily.visitors`, da `statistics_visitor_relationships`).
- Tabella `wp5w_referrer_daily`, con i siti di provenienza di chi entra da un contenuto.

### Changed
- Schema del database alla versione 2: l'aggiornamento è automatico, ma per popolare i nuovi dati serve `wp 5w etl --full` oppure «Reimporta tutto lo storico».

## [0.1.0] — 2026-10-14

### Added
- Tabelle aggregate `wp5w_site_daily`, `wp5w_object_daily`, `wp5w_entry_daily`, `wp5w_dim_daily` e `wp5w_gsc_daily`.
- Sorgenti WP Statistics 14.x e Rank Math Analytics, con controllo dello schema prima di ogni import.
- ETL idempotente a blocchi mensili. Conserva i giorni già eliminati dalle sorgenti e deduplica le righe di Search Console.
- Cron giornaliero alle 4:00 (ultimi 7 giorni) e import completo dopo l'attivazione.
- Pagina **5W** in wp-admin, con le schede Panoramica (KPI, andamento, canali, contenuti più visti) e Stato.
- Comandi WP-CLI `wp 5w status` e `wp 5w etl`.
- Aggiornamenti automatici dalle release di GitHub.
