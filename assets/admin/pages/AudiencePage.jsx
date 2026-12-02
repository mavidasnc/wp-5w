import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Notice, Spinner } from '@wordpress/components';
import { api, formatDay, formatNumber } from '../api';
import BarChart from '../components/BarChart';
import QueryTable from '../components/QueryTable';
import ShowMore from '../components/ShowMore';
import Card from '../components/Card';
import AudienceDimensions from '../components/AudienceDimensions';
import Campaigns from '../components/Campaigns';
import OnlineNow from '../components/OnlineNow';
import Referrers from '../components/Referrers';

// Indice 0 = lunedì (getUTCDay() spostato di 6, ISO-8601).
const WEEKDAYS = [
	__( 'Lunedì', 'wp-5w' ),
	__( 'Martedì', 'wp-5w' ),
	__( 'Mercoledì', 'wp-5w' ),
	__( 'Giovedì', 'wp-5w' ),
	__( 'Venerdì', 'wp-5w' ),
	__( 'Sabato', 'wp-5w' ),
	__( 'Domenica', 'wp-5w' ),
];

// Barre in blu (totali), linee in arancio (medie al giorno), per distinguerle a colpo d'occhio.
const COLORS = { visitors: '#72aee6', views: '#2271b1', avgVisitors: '#f0b849', avgViews: '#d63638' };

/**
 * Nome del giorno della settimana di una data Y-m-d.
 *
 * @param {string} day Data.
 */
const weekdayOf = ( day ) => WEEKDAYS[ ( new Date( `${ day }T12:00:00Z` ).getUTCDay() + 6 ) % 7 ];

/**
 * Nome del mese e anno di una chiave Y-m (es. «ottobre 2026», o «ott 2026» in forma breve).
 *
 * @param {string} month Mese.
 * @param {string} style 'long' o 'short'.
 */
const monthLabel = ( month, style = 'long' ) =>
	new Date( `${ month }-15T12:00:00Z` ).toLocaleDateString( 'it-IT', { month: style, year: 'numeric', timeZone: 'UTC' } );

export default function AudiencePage() {
	const [ data, setData ] = useState( null );
	const [ error, setError ] = useState( null );

	useEffect( () => {
		api( '/admin/audience' )
			.then( setData )
			.catch( ( e ) => setError( e.message ) );
	}, [] );

	if ( error ) {
		return <Notice status="error" isDismissible={ false }>{ error }</Notice>;
	}
	if ( ! data ) {
		return <Spinner />;
	}

	// Grafici in ordine cronologico, tabelle con il più recente in alto.
	const week = data.week.days;
	const months = data.half_year.months;
	const weekDesc = [ ...week ].reverse();
	const monthsDesc = [ ...months ].reverse();
	const current = months.length ? months[ months.length - 1 ].month : null;
	const forecast = data.half_year.forecast;

	// Previsione del mese in corso: barra chiara impilata sopra quella reale, alta quanto manca alla previsione (il tooltip dice il totale previsto).
	const forecastSeries = ( metric, label ) => ( {
		label,
		data: months.map( ( row ) => ( row.month === current ? Math.max( 0, forecast[ metric ] - row[ metric ] ) : null ) ),
		tooltipData: months.map( ( row ) => ( row.month === current ? forecast[ metric ] : null ) ),
		color: COLORS[ metric ],
		stack: metric,
		ghost: true,
	} );
	const monthBars = [
		{ label: __( 'Visitatori', 'wp-5w' ), data: months.map( ( row ) => row.visitors ), color: COLORS.visitors, stack: 'visitors' },
		...( forecast ? [ forecastSeries( 'visitors', __( 'Previsione visitatori', 'wp-5w' ) ) ] : [] ),
		{ label: __( 'Visualizzazioni', 'wp-5w' ), data: months.map( ( row ) => row.views ), color: COLORS.views, stack: 'views' },
		...( forecast ? [ forecastSeries( 'views', __( 'Previsione visualizzazioni', 'wp-5w' ) ) ] : [] ),
	];

	return (
		<div className="wp5w-audience">
			<OnlineNow />

			<div className="wp5w-columns">
				<section className="wp5w-card">
					<h2>{ __( 'Ultimi 7 giorni', 'wp-5w' ) }</h2>
					<BarChart
						labels={ week.map( ( day ) => `${ weekdayOf( day.day ).slice( 0, 3 ) } ${ formatDay( day.day ).slice( 0, 5 ) }` ) }
						series={ [
							{ label: __( 'Visitatori', 'wp-5w' ), data: week.map( ( day ) => day.visitors ), color: COLORS.visitors },
							{ label: __( 'Visualizzazioni', 'wp-5w' ), data: week.map( ( day ) => day.views ), color: COLORS.views },
						] }
					/>
					<table className="widefat striped wp5w-table">
						<thead>
							<tr>
								<th>{ __( 'Giorno', 'wp-5w' ) }</th>
								<th className="num">{ __( 'Visitatori', 'wp-5w' ) }</th>
								<th className="num">{ __( 'Visualizzazioni', 'wp-5w' ) }</th>
							</tr>
						</thead>
						<tbody>
							{ weekDesc.map( ( day ) => (
								<tr key={ day.day }>
									<td>
										{ weekdayOf( day.day ) } <span className="wp5w-type">{ formatDay( day.day ) }</span>
									</td>
									<td className="num">{ formatNumber( day.visitors ) }</td>
									<td className="num">{ formatNumber( day.views ) }</td>
								</tr>
							) ) }
						</tbody>
					</table>
					<p className="wp5w-note">{ __( 'Il giorno di oggi è parziale.', 'wp-5w' ) }</p>
				</section>

				<section className="wp5w-card">
					<h2>
						{ __( 'Ultimi 6 mesi', 'wp-5w' ) }{ ' ' }
						<span className="wp5w-type">
							{ formatDay( data.half_year.range.from ) } – { formatDay( data.half_year.range.to ) }
						</span>
					</h2>
					<BarChart
						labels={ months.map( ( row ) => monthLabel( row.month, 'short' ) ) }
						series={ [
							...monthBars,
							{ label: __( 'Media visitatori al giorno', 'wp-5w' ), data: months.map( ( row ) => row.avg_visitors ), color: COLORS.avgVisitors, line: true },
							{ label: __( 'Media visualizzazioni al giorno', 'wp-5w' ), data: months.map( ( row ) => row.avg_views ), color: COLORS.avgViews, line: true },
						] }
					/>
					<table className="widefat striped wp5w-table">
						<thead>
							<tr>
								<th>{ __( 'Mese', 'wp-5w' ) }</th>
								<th className="num">{ __( 'Giorni', 'wp-5w' ) }</th>
								<th className="num">{ __( 'Visitatori', 'wp-5w' ) }</th>
								<th className="num">{ __( 'Visualizzazioni', 'wp-5w' ) }</th>
								<th className="num">{ __( 'Media visit.', 'wp-5w' ) }</th>
								<th className="num">{ __( 'Media visual.', 'wp-5w' ) }</th>
							</tr>
						</thead>
						<tbody>
							{ monthsDesc.map( ( row ) => (
								<tr key={ row.month }>
									<td className="wp5w-nowrap">
										{ monthLabel( row.month ) }
										{ row.month === current && <span className="wp5w-type">{ __( 'in corso', 'wp-5w' ) }</span> }
									</td>
									<td className="num">{ formatNumber( row.days ) }</td>
									<td className="num">
										{ formatNumber( row.visitors ) }
										{ row.month === current && forecast && (
											<span className="wp5w-type">
												{ __( 'previsti', 'wp-5w' ) } { formatNumber( forecast.visitors ) }
											</span>
										) }
									</td>
									<td className="num">
										{ formatNumber( row.views ) }
										{ row.month === current && forecast && (
											<span className="wp5w-type">
												{ __( 'previste', 'wp-5w' ) } { formatNumber( forecast.views ) }
											</span>
										) }
									</td>
									<td className="num">{ formatNumber( row.avg_visitors ) }</td>
									<td className="num">{ formatNumber( row.avg_views ) }</td>
								</tr>
							) ) }
						</tbody>
					</table>
					<p className="wp5w-note">
						{ __( 'Barre: totali del mese (asse sinistro). Linee: media al giorno (asse destro), calcolata sui giorni con dati, quindi confrontabile anche per il mese in corso.', 'wp-5w' ) }{ ' ' }
						{ forecast
							? sprintf(
									/* translators: 1: giorni finiti del mese usati per la media, 2: giorni del mese. */
									__( 'Previsione del mese in corso (barra chiara sopra quella piena): media al giorno dei giorni già finiti con dati (%1$d, oggi escluso), per i %2$d giorni del mese.', 'wp-5w' ),
									forecast.days,
									forecast.month_days
							  )
							: __( 'La previsione del mese in corso compare dal secondo giorno del mese, quando c\'è almeno un giorno finito.', 'wp-5w' ) }
					</p>
				</section>
			</div>

			<AudienceDimensions />

			<Campaigns />

			<Referrers />

			<Card
				id="keywords"
				title={
					<>
						{ __( 'Keyword degli ultimi 7 giorni disponibili', 'wp-5w' ) }{ ' ' }
						{ data.keywords.range && (
							<span className="wp5w-type">
								{ formatDay( data.keywords.range.from ) } – { formatDay( data.keywords.range.to ) }
							</span>
						) }
					</>
				}
			>
				<ShowMore rows={ data.keywords.rows } size={ 15 }>
					{ ( rows ) => <QueryTable rows={ rows } extra change={ data.keywords.comparable } /> }
				</ShowMore>
				<p className="wp5w-note">
					{ __( 'Search Console pubblica i dati con 2-3 giorni di ritardo.', 'wp-5w' ) }{ ' ' }
					{ data.keywords.comparable
						? __( 'Variazione: differenza di click rispetto ai 7 giorni precedenti.', 'wp-5w' )
						: __( 'Nessun confronto: i 7 giorni precedenti non sono coperti dai dati.', 'wp-5w' ) }
				</p>
			</Card>
		</div>
	);
}
