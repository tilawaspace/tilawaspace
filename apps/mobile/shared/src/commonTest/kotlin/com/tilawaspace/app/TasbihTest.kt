package com.tilawaspace.app

import com.tilawaspace.app.data.TasbihEngine
import com.tilawaspace.app.data.TasbihEvent
import com.tilawaspace.app.data.TasbihState
import kotlin.test.Test
import kotlin.test.assertEquals

class TasbihTest {
    private val day = "2026-12-17"

    private fun taps(s0: TasbihState, n: Int): Pair<TasbihState, TasbihEvent> {
        var s = s0; var e = TasbihEvent.COUNT
        repeat(n) { val r = TasbihEngine.tap(s, day); s = r.first; e = r.second }
        return s to e
    }

    @Test
    fun roundCompletesAtTargetAndNextTapStartsAnother() {
        val (s, e) = taps(TasbihEngine.select(TasbihState(), "subhan"), 33)
        assertEquals(TasbihEvent.ROUND, e)
        assertEquals(33, s.count); assertEquals(1, s.rounds)
        val (s2, e2) = TasbihEngine.tap(s, day)
        assertEquals(TasbihEvent.COUNT, e2); assertEquals(1, s2.count); assertEquals(1, s2.rounds)
        assertEquals(34, s2.today); assertEquals(34L, s2.total); assertEquals(34L, s2.per["subhan"])
    }

    @Test
    fun afterPrayerProgramRuns33_33_33_1() {
        var s = TasbihEngine.startProgram(TasbihState())
        val (a, e1) = taps(s, 33); assertEquals(TasbihEvent.STEP, e1); assertEquals("subhan", a.cur)
        val (b, _) = taps(a, 1); assertEquals("hamd", b.cur); assertEquals(1, b.count)
        val (c, e3) = taps(b, 32 + 33 + 1)
        assertEquals("tahlil_full", c.cur); assertEquals(TasbihEvent.PROGRAM, e3); assertEquals(1, c.rounds)
        assertEquals(100, c.today)
        s = TasbihEngine.tap(c, day).first
        assertEquals("subhan", s.cur); assertEquals(0, s.seq); assertEquals(1, s.count)
    }

    @Test
    fun undoTakesBackACountAndAFinishedRound() {
        val (s, _) = taps(TasbihState(), 33)
        val u = TasbihEngine.undo(s)
        assertEquals(32, u.count); assertEquals(0, u.rounds); assertEquals(32, u.today)
        assertEquals(TasbihState().count, TasbihEngine.undo(TasbihState()).count)
    }

    @Test
    fun newDayStartsTodayAtZeroAndKeepsTotals() {
        val (s, _) = taps(TasbihState(), 10)
        val t = TasbihEngine.tap(s, "2026-12-18").first
        assertEquals(1, t.today); assertEquals(11L, t.total)
        assertEquals(10, t.days[day]); assertEquals(1, t.days["2026-12-18"])
    }

    @Test
    fun customTargetAndJsonRoundTrip() {
        val s = TasbihState(targets = mapOf("subhan" to 5))
        val (r, e) = taps(s, 5)
        assertEquals(TasbihEvent.ROUND, e); assertEquals(5, r.count)
        val (json, _) = TasbihEngine.tapJson(TasbihEngine.encode(r))
        assertEquals(1, TasbihEngine.decode(json).count)
        assertEquals("hamd", TasbihEngine.decode(TasbihEngine.nextJson(TasbihEngine.encode(TasbihState(items = TasbihEngine.PRESETS)))).cur)
    }
}
