# Excerpts for the diatonic excerpts demo

> 🤖 **Agent-written.** This document was written by an AI agent.

`excerpts.json` holds one short melody for each note of the diatonic scale, in the mode centered on that note. Each was chosen because the notes that set its mode apart are easy to hear. The demo (`/demos/diatonic-excerpts/`) transposes each one onto the story's scale and labels it only by its note (see `model.ts`).

Each excerpt keeps its melody only. Its notes are `[onset, duration, MIDI number, degree]`, with onset and duration in quarter notes and the degree relative to the piece's own tonic, e.g. `1`, `b3` or `#4`. Every melody stays within its mode.

They were taken from a set of excerpts prepared with their scores, MIDI files and note lists. That set's `tools/build_excerpts.py` shows how each was cut.

| Note | Mode       | Excerpt                                                       | Source and license                                                    |
| ---- | ---------- | ------------------------------------------------------------- | --------------------------------------------------------------------- |
| α    | Lydian     | Fauré, _Lydia_ Op. 4 No. 2, the first vocal phrase            | OpenScore Lieder, CC0                                                 |
| β    | Ionian     | _Joy to the World_ (Antioch), bars 1–8                        | Mutopia Project, public domain                                        |
| γ    | Mixolydian | _To Cashel I'm Going_, a jig, A part                          | Ryan's Mammoth Collection (1883), public domain; music21 corpus (BSD) |
| δ    | Dorian     | _Drunken Sailor_, verse                                       | Traditional; CC0 transcription                                        |
| ε    | Aeolian    | _The First of May_, a reel, A part                            | Ryan's Mammoth Collection (1883), public domain; music21 corpus (BSD) |
| ζ    | Phrygian   | Luther and Bach, _Aus tiefer Not_ BWV 38.6, soprano, bars 3–5 | Public domain; music21 corpus (BSD)                                   |
| η    | Locrian    | An original study                                             | CC0                                                                   |
