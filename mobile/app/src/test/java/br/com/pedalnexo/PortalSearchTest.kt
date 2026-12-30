package br.com.pedalnexo
import org.junit.Assert.*
import org.junit.Test
class PortalSearchTest {
    @Test fun blankReturnsAll() { assertEquals(portalDestinations, searchDestinations("  ")) }
    @Test fun accentInsensitive() { assertEquals(listOf("/protecao"), searchDestinations("PROTECAO").map { it.path }) }
    @Test fun multipleTerms() { assertEquals(listOf("/achar-bike"), searchDestinations("altura orçamento").map { it.path }) }
    @Test fun unknownIsEmpty() { assertTrue(searchDestinations("xyz987").isEmpty()) }
    @Test fun pathsAreUnique() { assertEquals(portalDestinations.size, portalDestinations.map { it.path }.distinct().size) }
}
