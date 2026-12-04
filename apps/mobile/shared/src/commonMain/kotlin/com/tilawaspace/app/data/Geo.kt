package com.tilawaspace.app.data

import io.ktor.client.request.get
import io.ktor.client.request.parameter
import kotlinx.serialization.Serializable

@Serializable
data class Country(val code: String, val en: String, val ar: String)

@Serializable
data class CountryList(val countries: List<Country> = emptyList())

@Serializable
data class CityResult(val cities: List<String> = emptyList(), val total: Int = 0, val ar: Map<String, String> = emptyMap())

suspend fun Api.geoCountries(): List<Country> = client.get("geo/countries").read<CountryList>().countries
suspend fun Api.geoCities(code: String, q: String): CityResult =
    client.get("geo/countries/$code/cities") { parameter("limit", 200); if (q.isNotBlank()) parameter("q", q) }.read()

/** Countries (stored by English name, shown in the app language), cached for the session. */
object Geo {
    private var cache: List<Country>? = null
    suspend fun countries(): List<Country> = cache ?: AppState.api.geoCountries().also { cache = it }
}
