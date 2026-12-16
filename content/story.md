<!-- Generated from Notion by `npm run import:notion`, from content/story.json. Edits here are overwritten, and the site doesn't read this file. -->

# The Fake Story of Music

If, like me, you love music and you need to know the *why’s* behind everything, maybe you have wondered:

- Where does our system of major and minor keys come from?
- How did we end up with a system of 7 named notes, with “accidental” notes between some of them?

I have a story for you, to help answer these questions, and many more.

Welcome to The Fake Story of Music, a highly interactive project exploring why our music system is the way it is, building up from first principles and using more than 50 demos to allow you to hear, see, and play with the concepts.

## Intro

Our system of music terminology, notation, and theory is *convoluted*, and from my earliest days playing with keyboards and learning to read sheet music, I have wondered, *“where did all this stuff come from?”* 

Did it have to be this way? This project is my attempt to put everything I have learned about this topic into a digestible narrative.

#### Who this is for?

- If you play music and have always been curious about music theory, my hope is that this project will teach you concepts you may have struggled to understand and give you a strong foundation for further exploration.
- If you already have a strong basis in music theory, my hope is that this project will give you new ways to see how concepts you already know are connected.
- If you are an academic or music educator, my hope is that this project will give you ideas on how to make music theory more approachable for students.

#### What is a fake story?

This is not a formal history of how the development of music *actually* happened, which was way more complex and nonlinear. It may even be unknowable. History is an incomplete record of snapshots of people’s thinking. But on some level, I don’t think this makes my story *wrong*. My goal is to help make sense of why we converged on the system we have, not to produce a rigorous work of history. As they say, “the map is not the territory”.[^25a664f4] This is a map.

[^25a664f4]: Maps omit and simplify the infinite complexity of the real world into the details that are important for specific situations. They can be very useful, even if they’re wildly inaccurate.

I hope that this map gives you a hub for further exploring music theory, a topic which can be unbelievably disorienting, arcane, and prone to quackery. But learning music theory is also great fun once you have built strong conceptual frameworks in your mind.

The part of this that’s “fake” is the linearity of it and my intentional avoidance of names and dates. But the underlying concepts are all based on widely agreed upon knowledge of the math and physics behind sound and the studies of how we perceive it. This is just one way of making sense of music.

> Continue reading this section for more context on this project, or:
>
> - [Skip to Part 1 to understand how musical sound works](Part%201:%20Tones)
> - [Skip to Part 2 to get directly into scales](/p/965fc5b8e2dc4c979ee582f68d17c408#15e5fa8ff6f580619135dcc5a39a13d9)

### What kind of music are we talking

Music is a lot of things and it’s different around the world, so we should be clear on what type of music we’re discussing. The Fake Story of Music explores the underpinnings of mainstream Western-style music, with its 12-tone pitch system and major / minor tonality[^88b11111]. 

[^88b11111]: I don’t want to get bogged down in definitions at this point, because we will build up to what major / minor tonality is, but for now, let’s think of it as the quality of music being based around chord progressions with major and minor chords, as is typical of most popular music.

Please don’t read too much into the word “Western” here. It is just a placeholder. Our music didn’t fully originate in the West and it’s certainly not owned by the West. And by “mainstream”, I mean the conventions of the music popular today from the Baroque era through contemporary genres.

I know enough about music history to know there has *never* been a time when composers limited themselves to the major / minor paradigm. But it seems to me that the vast majority of music that is listened to by Western audiences does, and this holds across a huge range of genres. This series seeks to explain, or justify, that convergence.

The key distinguishing feature of Western music is its focus on harmony, which is the effect produced by tones of different pitches happening at the same time. Typically, there’s at least one identifiable melody coexisting with supporting tones, creating a harmonic progression.

### Where we’re going

The goal of this series is to build a mental model for our musical system, brick-by-brick, untangling the web of definitions we’re usually asked to take as a given. For this reason, I try not to name each concept by its familiar name until I think we’ve fully justified it. That might be annoying if you already know what something is supposed to be called, but please bear with me, because we will eventually get to the actual terminology.

I believe that our system emerged due to the objective realities of acoustics and perception of sound, combined with the pull towards systems that balance *creative potential* with *manageable complexity*—for composers, listeners, and instrument designers. These factors acted as an “invisible hand”, guiding the evolution of our musical system. The result is a beautiful and adaptable system.

There’s so much more that could be written about every topic I’ll touch on, but I have tried to introduce each new concept only when I think it adds substantially to the understandability of the story. In the footnotes and Further Reading, I have left breadcrumbs for further exploration. This hopefully keeps us on track through a narrative that is already very complicated.

### Assumptions and scope

We are going to go pretty deep in this exploration, but there are a few assumptions[^2f698be2] that we will have to take for granted. We’re not going to unpack them, but it’s useful to call them out:

[^2f698be2]: I credit these assumptions to Dmitri Tymoczko.

- People like melodies built from a small collection of pitches.
- People like melodies that go up and down in small steps, mixing in some bigger jumps up and down, and using repeating patterns
- People like melodies that have a sense of being centered on a primary pitch.
- People like how certain tones sound simultaneously, but other combinations can sound less pleasant or less stable. Generally, bigger gaps than the steps in melodies are preferred.
- People like the sound of melodies happening at the same time, especially when the tones in each melody sound good together.

As it happens, there’s a tension between melodic and harmonic concerns:

***People like melodies that mostly move in small steps, but like harmonies where there are bigger gaps between tones***.[^a2de46a9]

[^a2de46a9]: There is *a lot* to be said for why this is, from the perspectives of neuroscience and anatomy, but it’s out of scope of what I want to cover here. I am going to take this as a given.

There are countless ways to create collections of pitches for making music, but Western music and global pop have converged on one particular system of 12 tones, and I hope to explain why. Along the way, we’ll touch on some of the questions I had for years, which drove me way down this rabbit hole when I was a grad student in Music Technology:

- Where did this concept of “major” and “minor” come from, which we apply to intervals, chords, and scales?
- How did we get this layered system of 7-tone diatonic scales and 12-tone chromatic scales?
- What’s up with the pentatonic scale, often used for soloing?
- What’s up with flats and sharps? Why do we have two names for the black keys, flat and sharp?
- Why is our musical notation system the way it is?

Rhythm is extremely important to every sort of music, but it’s not my expertise, so I’m going to ignore it completely to focus on *tonality*: the interlinked melodic and harmonic aspects of mainstream Western music.

### A tip on perspective

Before we begin, my biggest suggestion for approaching this topic is to be able to move between multiple perspectives. Music is constantly changing, and our terminology for it reflects millennia of ideas and techniques. We regularly use terminology from a grab bag of languages, either in directly or lightly modified into English.

E.g.

- diatonic - Greek for “through the tones”
- minor - Latin for “small”
- forte - Italian for “strong”
- clef - French for “key”
- scale - English
- leitmotif - German for “leading motive”

As music changes, so do definitions of concepts. Because of this, the meaning of a term may depend on the context in which it is being used, and it is important to understand all of the meanings

Sometimes, we're kind of stuck with antiquated conventions. In these situations, I think it's best to neither accept those conventions uncritically nor completely reject them. 

Instead, I think it's useful to understand where the convention came from, and if I have a preferred way of looking at it, be able to map between the common way and my preferred way. You will see this in the ways in which I introduce my own notation to explore a concept, and then connect it with standard terminology when I think we've built the full background.

With that said, we are ready to dig in. 

---

## Part 1: Tones

*The story of the math behind sound waves we use to make our music.*

Tones are a particular type of sound, and they are the atomic element of Western music (and many other traditions). We’ll explore what makes a tone a tone, and why we use the particular types of tones we use.

> This section introduces some basic science behind musical sounds, but if you want to get right into notes and scales, you can [skip to Part 2](/p/965fc5b8e2dc4c979ee582f68d17c408#15e5fa8ff6f580619135dcc5a39a13d9).

### What’s in a tone

A tone is a sound that has an identifiable *pitch*, which is its sense of relative “highness” or “lowness”. Most everyday sounds aren’t tones, like clicks, rumbles, chirps, chatter, and pops.

The most basic tone is a pure tone, which can be modeled by a sine function with a single frequency. Sound is created by variations in sound pressure and the *frequency* of a pure tone is how many times per second the sound pressure drops and rises around its average level. Frequency is the main determinant of the quality of sound we hear as pitch. The size of those variations is called the *amplitude* of the wave, and determines how loud the sound is.

**Demo:** [pure-tone](https://fakestory.music/demos/pure-tone/) (pure-tone)

### Anatomy of a tone

Real world tones have complex waveforms, which can be seen as being composed of multiple pure tones at a collection of frequencies. These components are called partial tones, or more commonly, *partials*. What sounds to us like a single tone is actually a collection of partials occurring together. Our ears and brains merge these into a single sound, much in the same way our eyes and brains perceive a mix of wavelengths of light as single colors.

Physically speaking, tones are created by objects that resonate, which means that they hold energy at specific frequencies, vibrate, and push the air around them. Our ears pick up those vibrations from the air, turn them into signals on our auditory nerve, and our brain integrates them into our conscious experience of the world. Musical instruments are designed to resonate in ways that produce desired mixes of partials.

In particular, we tend to use *harmonic tones*, in which the tone has a fundamental frequency, which is the partial with the lowest frequency, and *harmonic overtones*, which are partials with frequencies that are the fundamental frequency multiplied by a whole number.

For instance, a harmonic tone with a fundamental frequency of 100Hz will have overtones at 200Hz, 300Hz, 400Hz, 500Hz, 600Hz and so on.

### Harmonic tone demo

The particular mix of partials is one of the main things that differentiates the sound qualities of instruments playing the same note, which is known as *timbre*. Use the demo to experiment with using various numbers of partials. Try keeping the fundamental frequency fixed while adding more partials. In the context of this demo, you may be able to hear the partials separately as you add and subtract them, but generally, our brains tend to fuse all of the partials into one tone.

**Demo:** [harmonic-tone](https://fakestory.music/demos/harmonic-tone/) (harmonic-tone)

In this series, there are a bunch of interactive demos designed to let you hear and play with the concepts we cover. The tones in these demos are created by this exact same method. Given a fundamental frequency, I make a partial at that frequency and partials at the overtone frequencies. By giving those partials different amplitudes relative to each other and fading them all in and out, I can simulate something that sounds enough like a natural tone[^d335bbac] to demonstrate the concepts.

[^d335bbac]: This is called additive synthesis, and it’s the most basic of many approaches to sound synthesis. Along with sampling, which is the playback of prerecorded sound, sound synthesis is a core building block of electronic music.

Woodwind, brass, and string instruments naturally produce harmonic tones, as does the human singing voice. Most other sounds in the world are not harmonic. They sound like clicks or thumps if they are very short in duration. If they are resonant, they tend to sound like metallic rings and clangs[^77972d32].

[^77972d32]: Saying “sounds metallic” actually gets the causality backwards. As it turns out, most objects in the world are not very resonant. Things like metal plates and solid blocks are some of the few things we normally encounter that are resonant and nonharmonic, so in our minds we think nonharmonic sounds are metallic, rather than metallic things sounding nonharmonic.

**Demo:** [clang](https://fakestory.music/demos/clang/) (clang)

### Sonic compatibility

The basis of harmony is that some combinations of tones sound better than other combinations, and there are principles that determine compatibility. Tones that sound good together are called *consonant*, and those that don’t are *dissonant*. Generally, consonant combinations of tones tend to have strong overlap of their partials. For harmonic tones, the overlap is greatest when the fundamental frequencies of the tones are close to ratios with small, whole numbers. This is because the partials of each tone are related to their fundamental frequencies by whole numbers.

**Demo:** [harmonic-compatibility](https://fakestory.music/demos/harmonic-compatibility) (harmonic-compatibility)

### Harmonic instruments

Music in many cultures has converged on harmonic instruments, which are instruments that produce harmonic tones. Very similar harmonic instruments have been independently invented numerous times by human cultures. There are several reasons for this:

- Harmonic instruments are resonant — because a harmonic instrument retains the energy put into it, it produces sound for an extended period of time, allowing for music to be created that emphasizes the tones produced.
- Harmonic instruments are predictable — restricting our music to tones that have harmonic partials means all instruments follow the same rules for consonance. This makes it possible to develop musical systems and theories.

There *are* alternatives to harmonic instruments and music. Percussion instruments tend to be nonharmonic. So are bells and idiophones (although they are often designed to be somewhat harmonic). There are also avant garde forms of music that lean heavily on dissonance. But this series is concerned specifically with tonal music.

---

## Part 2: Pitch Math

*The story of how we can use math to describe collections of notes.*

In every form of music that uses fixed scales, math is used to build collections of notes to choose from. Generally, a base note is chosen and other notes are picked with a relation to the base note. Before we explore the scales of Western music, we need to build up some math and vocabulary for how to build these collections.

This part will introduce concepts and tools that differ from standard terminology, but bear with me, because this will give us a clean basis for understanding when we bridge to standard terminology in the following parts.

### Building a scale

Starting from a base note, we can build scales by adding new notes that are complementary to our starting note. I want to call out a guiding principle we’ll be going for as we build our scales. We want scales that give opportunities for creating melodies and harmonies, and there’s a duality between melodic and harmonic concerns:

***People like melodies that mostly move in small steps, but people like harmonies where there are bigger gaps between tones***.

Keep this in the back of your mind.

Instead of using our traditional note naming system, I'm going to introduce a naming system for building scales. We will start from a base note, which we’ll call $\alpha$, and every time we add a new note, we'll use the next Greek letter. 

In a project whose goal is to demystify terminology, I am wary of introducing new terminology. But I concluded that it is for the best. Our naming system will do several things for us:

- Gives us an ordered list of names that doesn’t conflict with ordinary letters.
- Lets us build up to the concepts I want demonstrate, free from the baggage of standard notation. And then we will sync up with standard notation as the concepts are fully covered. 
- Establishes an unambiguous definition for each note. By contrast, the notes of  standard notation are ambiguous. Their tuning conventions changed over time. That makes discussing the tuning conventions—as we will—awkward.

Anywhere a Greek letter appears, you can hover your mouse over it to get a tooltip reminder of its name and what number it is in the alphabet, so you won’t have to memorize this list.

1. **α** – Alpha
2. **β** – Beta
3. **γ** – Gamma
4. **δ** – Delta
5. **ε** – Epsilon
6. **ζ** – Zeta

1. **η** – Eta
2. **θ** – Theta
3. **ι** – Iota
4. **κ** – Kappa
5. **λ** – Lambda
6. **μ** – Mu

1. **ν** – Nu
2. **ξ** – Xi
3. **ο** – Omicron
4. **π** – Pi
5. **ρ** – Rho
6. **σ** – Sigma

1. **τ** – Tau
2. **υ** – Upsilon
3. **φ** – Phi
4. **χ** – Chi
5. **ψ** – Psi
6. **ω** – Omega

### The octave

For the purpose of this project, all of the scales we will consider fit within the space between two notes related by a 2:1 ratio.

Every note has a fundamental frequency. We’re going to start our journey with a single note at <dynamic-content expr="base tone">200Hz</dynamic-content>, which I’m going to call $\alpha_1$.

**Demo:** [Our base tone](https://fakestory.music/demos/note-buttons/?buttons=%CE%B11&title=Our%20base%20tone) (note-buttons: `buttons=α1`)

If you double α1’s frequency to <dynamic-content expr="base tone + octave">400Hz</dynamic-content>, you get a new note that sounds almost exactly the same, just “higher”. We say the new note is an [*octave*](https://fakestory.music/terminology/octave) above the first one. We’ll call it $\alpha_2$.

**Demo:** [An octave up](https://fakestory.music/demos/number-line/?notes=%CE%B11,%CE%B12&scale=hertz&ring=%CE%B12&title=An%20octave%20up) (number-line: `notes=α1,α2`, `scale=hertz`, `ring=α2`)

If you divide its frequency in half, you get a new note at <dynamic-content expr="base tone - octave">100Hz</dynamic-content>, an octave below. We’ll call it $\alpha_0$. 

**Demo:** [An octave down](https://fakestory.music/demos/number-line/?notes=%CE%B10,%CE%B11,%CE%B12&scale=hertz&ring=%CE%B10&title=An%20octave%20down) (number-line: `notes=α0,α1,α2`, `scale=hertz`, `ring=α0`)

In music, we consider notes an octave apart to be basically interchangeable, especially from the standpoint of harmony. This idea is called *octave equivalence*.

<dynamic-content expr="base tone">200Hz</dynamic-content> will be the base frequency of our scales, with all other pitches defined relative to that. The choice of <dynamic-content expr="base tone">200Hz</dynamic-content> for $\alpha_1$ is completely arbitrary. Everything you’ll read going forward works the exact same way with a different base frequency. To demonstrate this in a concrete way, if you change the base frequency in the controls menu, everything in the text and all of the sound in the demos will adjust.

### Our “happy interval”

We know that two notes sound nice together when they have a lot of overlap in their overtones[^c9d383e2], which happens when two notes have fundamental frequencies related by a simple ratio. Besides notes of the same pitch, which have a frequency ratio of 1:1 and notes separated by octaves, which are related by powers of 2, the next best thing you can do in terms of overlap is a frequency ratio of 3:2. I’ll call this our “happy interval[^29194d82]”.  We will eventually abandon this for the more familiar terminology, but stick with me.

[^c9d383e2]: I'm not going to cover the concepts of overtones and harmonics. I've seen lots of good explainers on this, Ave I don't think I have a unique take on it. Hopefully, you can trust me that simple ratios make notes sound good together. Todo: include links to good explainers, ideally, with demos. 
[^29194d82]: You might recognize this as a perfect fifth. But I’m avoiding using terminology until it makes sense. I don’t want to talk about a “fifth” pitch until we have 4 that come before it. So let’s not get ahead of ourselves.<br><br>(I made an exception for “octave”, which refers to 8 pitches. It was too difficult to work around.)<br><br>Lastly, don’t take “happy” literally, from an emotional perspective. It is just a shorthand word for the fact that this interval sounds correct and stable.

Since α1 is at <dynamic-content expr="base tone">200Hz</dynamic-content>, our second note will be at <dynamic-content expr="base tone">200Hz</dynamic-content> \* 3/2 = <dynamic-content expr="base tone + perfect fifth">300Hz</dynamic-content>. We’ll call this $\beta_1$.

**Demo:** [Our “happy interval”](https://fakestory.music/demos/number-line/?notes=%CE%B11%7C%CE%B21&scale=hertz&captions=Start%20with%20our%20base%20note,%20%CE%B11.%7CAdd%20%CE%B21,%20our%20%E2%80%9Chappy%20interval%E2%80%9D%20above%20%CE%B11.&title=Our%20%E2%80%9Chappy%20interval%E2%80%9D) (number-line: `notes=α1|β1`, `scale=hertz`, `captions=Start with our base note, α1.|Add β1, our “happy interval” above α1.`)

$\alpha_2$ is at <dynamic-content expr="base tone + octave">400Hz</dynamic-content>, so $\beta_2$ is at <dynamic-content expr="base tone + octave">400Hz</dynamic-content> \* 3/2 = <dynamic-content expr="base tone + octave + perfect fifth">600Hz</dynamic-content>.

**Demo:** [The happy interval, an octave up](https://fakestory.music/demos/number-line/?notes=%CE%B11,%CE%B21,%CE%B12%7C%CE%B22&scale=hertz&captions=Start%20with%20%CE%B11,%20%CE%B21%20and%20%CE%B12.%7CAdd%20%CE%B22,%20our%20happy%20interval%20above%20%CE%B12.&title=The%20happy%20interval,%20an%20octave%20up) (number-line: `notes=α1,β1,α2|β2`, `scale=hertz`, `captions=Start with α1, β1 and α2.|Add β2, our happy interval above α2.`)

Also notice that $\beta_2$ is twice the frequency of $\beta_1$. It is an octave above $\beta_1$, just like $\alpha_2$ is an octave above $\alpha_1$. When I play with these notes, compared to the octave example, it sounds more “colorful”. Having our β notes in the mix kind of highlights just how alike the octave notes sound.

**Demo:** [Alphas and betas together](https://fakestory.music/demos/note-buttons/?cells=play&grid=%CE%B10,%CE%B20,%CE%B11,%CE%B21,%CE%B12,%CE%B22,%CE%B13&title=Alphas%20and%20betas%20together) (note-buttons: `cells=play`, `grid=α0,β0,α1,β1,α2,β2,α3`)

### 3’s a crowd

It’s pretty limiting to have a two-note system, so we want to create some more notes to play with[^03a40baa]. If we can use a 3:2 ratio to produce a β from an α, why not see what happens when we apply the ratio to β? We’ll multiply β1 by $\frac{3}{2}$ to get a new note that is a 9:4 ratio above α1. This note is above α2, so we’re going to call it γ2. We’re trying to live within our home octave though, so we divide $\gamma_2$ by 2 to get $\gamma_1$ in the home octave. $\gamma_1$ has a $\frac{3}{2} * \frac{3}{2} * \frac{1}{2} = \frac{9}{8}$ ratio to $\alpha_1$.

[^03a40baa]: In actual music history, there is a lot of convergence on the “happy interval” as the way to get the 2nd pitch in a scale. From there, many different decisions have been made from where to go to get the 3rd pitch, and so on. In the fake story, we’re going to follow a process that was one of many ideas, before it became the standard.

**Demo:** [3’s a crowd](https://fakestory.music/demos/number-line/?notes=%CE%B11%7C%CE%B12,home%7C%CE%B21%7C%CE%B32%7C%CE%B31&scale=hertz&fit=1&captions=Start%20with%20%CE%B11.%7CAdd%20%CE%B12%20an%20octave%20above%20%CE%B11%20to%20define%20our%20home%20octave.%7CAdd%20%CE%B21,%20our%20happy%20interval%20above%20%CE%B11.%7CAdd%20%CE%B3,%20our%20happy%20interval%20above%20%CE%B21.%20Name%20it%20%CE%B32,%20because%20it%20is%20above%20%CE%B12.%7CAdd%20%CE%B31%20an%20octave%20below%20%CE%B32.&title=3%E2%80%99s%20a%20crowd) (number-line: `notes=α1|α2,home|β1|γ2|γ1`, `scale=hertz`, `fit=1`, `captions=Start with α1.|Add α2 an octave above α1 to define our home octave.|Add β1, our happy interval above α1.|Add γ, our happy interval above β1. Name it γ2, because it is above α2.|Add γ1 an octave below γ2.`)

### Musical pitch distance

At this point, we’re going to switch from thinking about pitch frequency, in Hz, to thinking about pitch distance in octaves. As we add more notes, this will make it easier to reason about the gaps between them. This is also a better match to how sound is perceived. To humans, $\alpha_2$ sounds the same distance above $\alpha_1$ as $\alpha_1$ does above $\alpha_0$, but in frequency space, the octaves become larger and larger.

**Demo:** [Octaves by hertz](https://fakestory.music/demos/number-line/?notes=%CE%B10,%CE%B11,%CE%B12,%CE%B13,%CE%B14,%CE%B15&scale=hertz&fit=1&title=Octaves%20by%20hertz) (number-line: `notes=α0,α1,α2,α3,α4,α5`, `scale=hertz`, `fit=1`)

Increasing pitch by an octave means multiplying frequency by 2, to get a 2:1 ratio. Instead, we’ll use a system where increasing pitch by an octave is adding 1 in pitch position units. We’ll call this the pitch line.

**Demo:** [Octaves by hertz](https://fakestory.music/demos/number-line/?notes=%CE%B10,%CE%B11,%CE%B12,%CE%B13,%CE%B14,%CE%B15&scale=cents&fit=1&title=Octaves%20by%20hertz) (number-line: `notes=α0,α1,α2,α3,α4,α5`, `scale=cents`, `fit=1`)

On the pitch line, adding a happy interval to some note means adding 702 cents to the first note’s position. 

**Demo:** [Our happy interval, by cents](https://fakestory.music/demos/number-line/?notes=%CE%B10,%CE%B20,%CE%B11,%CE%B21,%CE%B12,%CE%B22,%CE%B13,home&title=Our%20happy%20interval,%20by%20cents) (number-line: `notes=α0,β0,α1,β1,α2,β2,α3,home`)

If you’re interested where that number comes from, read the rest of this section. If you want to skip the math for now, that is fine, too, we’re not going to build on it.

Also, if you are familiar with thinking about pitch distance in cents, that is the same as multiplying octave units by 1200. We will introduce this later, but if you prefer thinking about intervals in cents, you can change switch to those units now.

**Demo:** [pitch-units](https://fakestory.music/demos/pitch-units/) (pitch-units)

#### The math

For a note $x_n$, where $x$ can be any of our Greek letters, let's define two functions:

$freq(x_n)$: the frequency of the note

$pos(x_n)$: the position of the note on the note line

To make $pos(x_n)$ work the way we want, let

So, $pos(\alpha_1) = 1$ and $pos(\alpha_2) = 2$. Easy peasy. In general for alpha notes,  $pos(\alpha_n) = n$. It’s the same as the note’s octave index.

Now, we want to figure out how to map from position to frequency. To get back to frequency:

$freq(\alpha_n) = basefreq * 2^{pos(\alpha_n) - 1}$

Raising 2 to the power of the octave index gives us the effect we need of doubling frequency every octave. 

Let's make sure this works for $\alpha_2$ ﻿

$freq(\alpha_2) = 200Hz * 2^{2 - 1}  = 200Hz * 2^1 = 200Hz * 2 = 400Hz$

Given the position of a note, we can determine its frequency. The position of alpha notes is trivial, but we need a formula that works for all of our notes is the way to assign a position to notes that aren't alpha notes. In other words, exactly where should $\beta_1$ fall on the note line between $\alpha_1$ and $\alpha_2$?

The answer is that every other note type will have an offset, which tells us how far it is above the nearest $\alpha$. We’ll define $pos(x_n) = n + offset_x$. Now we can substitute our $pos(x_n)$ formula into our $freq(x_n) = basefreq * 2^{n + offset_x - 1}$. 

We know the frequency of $\beta_1$, so we can calculate $offset_\beta$:

$freq(\beta_1) = 200Hz * 2^{1 + offset_\beta - 1} = 300Hz$

$2^{offset_\beta} = \frac{3}{2}$

$offset_\beta = log_2\frac{3}{2} = 0.585$

Multiplying by a 3:2 ratio on the frequency scale is the same as adding 0.585 on the pitch distance octave scale.[^0472e06e] 

[^0472e06e]: If you are familiar with measuring pitch distance in cents, there is a direct conversion. On the cents scale, an octave is 1200 cents. A perfect fifth is $0.585 * 1200¢ = 702¢$

Let’s solve for $offset_\gamma$ next, using the frequency for $\gamma_1$:

$freq(\gamma_1) = 200Hz * 2^{1 + offset_\gamma - 1} = 225Hz$

$2^{offset_\beta} = \frac{9}{8}$

$offset_\gamma = log_2\frac{9}{8} = 0.170$

### Introducing: the octave circle

Instead of showing our notes repeating along ptich lines across octaves, it is useful to arrange our notes in a circle on a single generic octave. With octave equivalence, we don’t actually need all of these copies of the same note. This gives us a more compact representation of our collection of notes, since the relationships between notes repeat every octave. The idea of identifying notes independently from octaves is called *pitch class*.

**Demo:** [line-to-circle](https://fakestory.music/demos/line-to-circle/) (line-to-circle)

The main quirk to keep in mind for the octave circle is that it is a little more abstract. Without specifying an octave, we don’t know what version of a pitch class to play. For the purposes of our demos, we’ll default to playing pitches in the home octave, between <dynamic-content expr="base tone">200Hz</dynamic-content> and <dynamic-content expr="base tone + octave">400Hz</dynamic-content>, but you can use the controls in the demo menu bar to play in other octaves. That is useful for playing with melodies.

**Demo:** [α, β and γ on the octave circle](https://fakestory.music/demos/scale-generator/?size=3&fixed=1&title=%CE%B1,%20%CE%B2%20and%20%CE%B3%20on%20the%20octave%20circle) (scale-generator: `size=3`, `fixed=1`)

### Octave circle arithmetic

Because we are now flattening all octaves into one circle, we can skip the process of explicitly subtracting an octave to get back into the home octave. Instead, we just loop right past α.

**Demo:** [From α to β to γ](https://fakestory.music/demos/scale-generator/?size=1&max=3&table=0&captions=Start%20with%20%CE%B1%7CAdd%20702%20cents%20to%20%CE%B1%20to%20get%20%CE%B2%7CAdd%20702%20cents%20to%20%CE%B2%20to%20get%20%CE%B3&title=From%20%CE%B1%20to%20%CE%B2%20to%20%CE%B3) (scale-generator: `size=1`, `max=3`, `table=0`, `captions=Start with α|Add 702 cents to α to get β|Add 702 cents to β to get γ`)

The octave circle works quite a bit like a clock. Imagine you had a medication that you had to take strictly every 7 hours, starting at midnight. You’d take it at midnight, 7 o’clock, 2 o’clock, 9 o’clock, 4 o’clock. etc.

### Two types of proximity

I want to pause here to point out a few things:

- When you order these notes in frequency, the best sounding notes *aren’t* the closest together in frequency. β notes sound great with α notes. But γ notes don’t sound as good with α notes, even though they’re only separated by 204 cents. ***What makes two notes sound good together is when their frequency ratio is a simple fraction*** (e.g. the numerator plus the denominator is small), **not** ***whether they are close together***. 3/2 is simpler than 9/8.

  **Demo:** [Two-note harmonies](https://fakestory.music/demos/note-buttons/?buttons=%CE%B11,%CE%B31%7C%CE%B11,%CE%B21&title=Two-note%20harmonies) (note-buttons: `buttons=α1,γ1|α1,β1`)
- Our spacing is a little wacky. We’ve got spacings of 204 cents, 498 cents and 498 cents. The spacing between γ1 and β1 is more than twice the spacing between α1 and γ1. That means if we make melodies with these 3 notes, we’re going to sound like we’re making uneven steps.

To restate a crucial fact, we have two different orderings of notes to keep in mind at the same time:

1. The ordering of the notes by frequency, once they are normalized to our home octave, between α1 and α2.
2. The ordering of how many steps of our process of stacking happy intervals it took to generate each note, which is a measure of how closely related each note is to the original note, α1.

---

## Part 3: The Diatonic Scale

*The story of how we got our 7-note scale, with its uneven gaps.*

Western music is based on the idea of scales, which are collections of possible notes for a piece of music. You make music by arranging notes from the scale in time. There are countless ways to build scales, but most of our music is designed around a very particular system of two scales.

### The familiar system

The keyboard design that we’re all familiar with illustrates the two most important scales of our musical system. If you only count the white keys, you get a 7-note scale, called the diatonic scale.  These notes are unequally spaced. Some have a black key between them and some don't.

**Demo:** [The diatonic scale](https://fakestory.music/demos/keyboard/?scale=diatonic&title=The%20diatonic%20scale) (keyboard: `scale=diatonic`)

If you count all of the keys, you get a 12-note scale, called the chromatic scale. These notes are equally spaced, either approximately or exactly, depending on choice of tuning. 

**Demo:** [The chromatic scale](https://fakestory.music/demos/keyboard/?scale=chromatic&title=The%20chromatic%20scale) (keyboard: `scale=chromatic`)

Modern music uses both of these scales *at the same time*. Most songs are heavily based on the diatonic scale, but use the additional 5 notes from the chromatic scale to make pieces more interesting, which is known as *chromaticism*. In diatonic music, the use of non-diatonic notes requires justification. If you take a music theory class, you learn a bunch of these techniques. 

Now, forget you saw that keyboard. I showed it to anchor where we’re going, but we’re going to build up to it from the very basics.

### The quest for even spacing

In [Part 2: Pitch Math](/p/965fc5b8e2dc4c979ee582f68d17c408#4335fa8ff6f580b4baf7dc6972f49cd2), we showed how to generate a collection of 3 notes from a base note, and now we will see what happens as we push this process forward to more notes. Adding our happy interval of 702 cents to γ, we get our 4th note. We’ll call it δ.

**Demo:** [Adding our 4th note](https://fakestory.music/demos/scale-generator/?size=3&max=4&table=notes&captions=Start%20with%20%CE%B1,%20%CE%B2%20and%20%CE%B3%7CAdd%20702%20cents%20to%20%CE%B3%20to%20get%20%CE%B4&title=Adding%20our%204th%20note) (scale-generator: `size=3`, `max=4`, `table=notes`, `captions=Start with α, β and γ|Add 702 cents to γ to get δ`)

Our next note is ε.

**Demo:** [Adding our 5th note](https://fakestory.music/demos/scale-generator/?size=4&max=5&table=notes&captions=Start%20with%20%CE%B1,%20%CE%B2,%20%CE%B3%20and%20%CE%B4%7CAdd%20702%20cents%20to%20%CE%B4%20to%20get%20%CE%B5&title=Adding%20our%205th%20note) (scale-generator: `size=4`, `max=5`, `table=notes`, `captions=Start with α, β, γ and δ|Add 702 cents to δ to get ε`)

This is a good time to tell you that this idea of stacking happy intervals and then normalizing everything back to a single octave is called *Pythagorean tuning*[^7c255779], or sometimes, *3-limit tuning*[^ecbc1b67].

[^7c255779]: Pythagoras didn’t invent this and he also talked about other ways to build scales. But whatever! For the purposes of this piece, when you think “Pythagorean” think of stacks of our happy 3:2 interval.
[^ecbc1b67]: “3-limit” refers to the fact that all of the ratios that relate the notes produced by Pythagorean tuning have numerators and denominators that only have 2 and 3 as factors. For example, the frequency ratio between β and α is 3:2, γ and α is 9:8, and δ and α is 27:16. <br><br>We will eventually look into tuning systems that allow other prime factors, or irrational ratios.

For the first time since we only had two notes, we have a roughly equal division of the octave. No gap is more than twice any other.

### The pentatonic scale

This five pitch collection is very special in music. It is called the *pentatonic* (5-tone) *scale*. It’s very familiar to people who play lead guitar, and it appears in music from many different cultures. You can do *a lot* melodically with a pentatonic scale.

The other nice thing about the pentatonic scale is that if you play any two notes together, they sound pretty good, especially if they aren’t separated by one of the small 204 cent gaps. In this demo, you can hear every possible combo, and as you can see, you can’t really go wrong.

**Demo:** [Pentatonic harmonies](https://fakestory.music/demos/note-buttons/?grid=%CE%B1,%CE%B3,%CE%B5,%CE%B2,%CE%B4&title=Pentatonic%20harmonies) (note-buttons: `grid=α,γ,ε,β,δ`)

Here are some famous songs that fit within the pentatonic scale.

**Demo:** [Pentatonic songs](https://fakestory.music/demos/scale-generator/?size=5&fixed=1&tune=linus-and-lucy,amazing-grace,taps&title=Pentatonic%20songs) (scale-generator: `size=5`, `fixed=1`, `tune=linus-and-lucy,amazing-grace,taps`)

This is our first scale that gives us melodic and harmonic options to work with, but having only 5 pitches is a bit limiting.

### Scales are forever

In music theory, when people use the word scale, they often mean the collection of tones in an octave *starting with a particular pitch*. But at this point, I want us to think of the pentatonic scale as more of a *scale type*: a repeating sequence of spacings between notes, with no starting or ending point. 

Here is our pentatonic scale arranged on an octave circle.

**Demo:** [Five notes on the octave circle](https://fakestory.music/demos/scale-generator/?size=5&fixed=1&title=Five%20notes%20on%20the%20octave%20circle) (scale-generator: `size=5`, `fixed=1`)

This representation shows that scales divide up an octave, emphasizing that no note is any more special than the others and the octave can begin and end on any note[^34524cf5]. 

[^34524cf5]: In tonal music, we’re accustomed to having a tonic note, which serves as the starting point of the scale. In my understanding of the older Western style of modal music, there was one extended scale (or multiple overlapping scales) and individual pieces were written in modes, which had a reciting tone and a final tone.

α1 has been special to us in this discussion because it’s our starting note for generating all the rest of the notes. But, musically speaking, it’s not that important[^f023d11d]. We’ll see later on that there are reasons other notes could stand out as our focal points.

[^f023d11d]: Imagine you have a harp designed with strings that are tuned to the pentatonic scale across a few octaves. You might choose to start and end a piece you’re composing on any of the strings. The person who designed the instrument started with a base note, but that’s not necessarily something that the composers and performers care about.

From this pentatonic scale type, we could build a specific pentatonic scale by saying let’s start our sequence on a note with our base frequency of <dynamic-content expr="base tone">200Hz</dynamic-content>, and then adding the intervals starting from *α*. Or, instead, we could add the intervals starting from any of our four other notes.

**Demo:** [Same starting pitch, different scale](https://fakestory.music/demos/scale-generator/?size=5&modes=1&pinned=1&tune=amazing-grace&title=Same%20starting%20pitch,%20different%20scale) (scale-generator: `size=5`, `modes=1`, `pinned=1`, `tune=amazing-grace`)

Varying the choice of starting note for a scale defines different *modes* of the scale type, and we’ll come back to modes in a later section. But you can see how each mode has a different vibe. But the scale, in theory, can start on any note and go upward or downward any number of steps, as long as the intervals are taken in order. Put another way, what defines a scale to us is the sequence of *spacings* between the pitches, which add up to 1200 cents.

### Onwards to 7 tones

If we take our happy interval process two steps further, it breaks up those 294 cent gaps.

**Demo:** [Adding our 6th and 7th notes](https://fakestory.music/demos/scale-generator/?size=5&max=7&table=notes&captions=Start%20with%20%CE%B1,%20%CE%B2,%20%CE%B3,%20%CE%B4%20and%20%CE%B5%7CAdd%20702%20cents%20to%20%CE%B5%20to%20get%20%CE%B6%7CAdd%20702%20cents%20to%20%CE%B6%20to%20get%20%CE%B7&title=Adding%20our%206th%20and%207th%20notes) (scale-generator: `size=5`, `max=7`, `table=notes`, `captions=Start with α, β, γ, δ and ε|Add 702 cents to ε to get ζ|Add 702 cents to ζ to get η`)

This set of intervals is called the *diatonic scale*. You have surely noticed this sounds like the major scale, with the exception of η sounding a bit off, but let’s not get ahead of ourselves! We still have a long way to go before we get to the major scale[^1f82b33b].

[^1f82b33b]: This scale is known as the *Lydian mode* of the diatonic scale. Most musicians learn about this much later than the major scale (Ionian mode) and minor scale (Aeolian mode). But in this Fake Story, as well as actual history, Lydian comes first. We’ll discuss later how the major scale came to supercede it.

Notice that this is somewhat less evenly divided than the pentatonic. We’ve got two gap sizes: 90 and 204 cents. These are often called the *semitone (*or *half step*) and *whole tone* (or *whole step*).

This 7-note scale has many of the same advantages of the pentatonic scale. It’s more difficult to work with, in that it’s easier to do things that sound bad. Adjacent notes in the diatonic scale sound dissonant together. But the diatonic scale lets people compose more complex music and use 3- and 4-note harmonies. We’ll get back to that in a bit.

### The fifth, perfect or not

Also, we can finally justify some familiar terminology for our happy interval. If α1 is the first note in our diatonic scale, then β1 is the fifth note. The gap is called a fifth[^84fd38d0] because of their positions in the scale, and it’s called a *perfect fifth* because the notes sound right together. Here are our perfect fifths.

[^84fd38d0]: It’s a bit unfortunate that the intervals are named by the number of steps they span, rather than the number of steps it takes to get from the bottom note of the interval to the top note. But what can ya do?

**Demo:** [Diatonic fifths](https://fakestory.music/demos/interval-lines/?title=Diatonic%20fifths) (interval-lines)

To summarize, we use this Pythagorean method to generate our diatonic scale, and we call the happy interval a “fifth” because of the distance between the notes once we have 7 tones in our scale. 

The final note we created was η1 at 612 cents, which is 584 cents below α2. But since our scale is stopping on η, α will always be the next note and is considered its fifth. Because it is a smaller interval than a perfect fifth, it is called a diminished fifth. As a harmony, the diminished fifth sounds significantly less pleasant than the perfect fifth.

### The diatonic circle of fifths

Instead of ordering the notes as they appear in the octave, we can arrange them in the sequence they were generated, with the final diminished fifth returning back to α. This is known as the *diatonic circle of fifths*.

**Demo:** [The diatonic circle of fifths](https://fakestory.music/demos/circle-of-fifths/?title=The%20diatonic%20circle%20of%20fifths) (circle-of-fifths)

In the demo, I dropped the circle so that we don’t confuse this with the octave circle. In this representation, there are no spaces between the notes where more notes could fit, just these 7 notes.

### Uneveness: a feature, not a bug

When I was younger, the diatonic scale’s lack of symmetry irked me, but I have come to realize that this is what gives the diatonic scale its creative potential. As we saw with the pentatonic scale, each note in the diatonic scale has a unique set of relationships to the other six, so a songwriter can select a focal note as one element of building the listening experience. This results in 7 diatonic modes, known by Greek names, even though they are actually unrelated to historic Greek music practices.

In this example, you can hear melodies based around each of the 7 diatonic notes. To help anchor you to the home note of each piece, there are a couple options for hearing the home note under the melody.

**Demo:** [diatonic-excerpts](https://fakestory.music/demos/diatonic-excerpts/) (diatonic-excerpts)

Of course, modern music doesn’t restrict itself to 7 notes. Next, we will build up to the 12-tone chromatic scale. That is where our musical system really begins to bloom. But don’t worry, the diatonic scale is not going anywhere.

---

## Part 4: The Chromatic Scale

*The story of how we got to a standard of 12 repeating notes as the basis for music, also known as the chromatic scale.*

So far, we only have half the story of where our keyboard comes from. Now we need to discover how we got the black keys.

### Why stop at 7?

You might have noticed a pattern in this process of expanding our set of tones. As we add tones at the next perfect fifth, it keeps breaking up one of the largest remaining gaps. In the diatonic scale, we have 5 gaps of 204 cents, so let’s add 5 more tones to break those up.

**Demo:** [From 7 notes to 12](https://fakestory.music/demos/scale-generator/?size=7&max=12&table=notes&captions=Start%20with%20the%20seven%20diatonic%20notes,%20%CE%B1%20to%20%CE%B7%7CAdd%20702%20cents%20to%20%CE%B7%20to%20get%20%CE%B8%7CAdd%20702%20cents%20to%20%CE%B8%20to%20get%20%CE%B9%7CAdd%20702%20cents%20to%20%CE%B9%20to%20get%20%CE%BA%7CAdd%20702%20cents%20to%20%CE%BA%20to%20get%20%CE%BB%7CAdd%20702%20cents%20to%20%CE%BB%20to%20get%20%CE%BC&title=From%207%20notes%20to%2012) (scale-generator: `size=7`, `max=12`, `table=notes`, `captions=Start with the seven diatonic notes, α to η|Add 702 cents to η to get θ|Add 702 cents to θ to get ι|Add 702 cents to ι to get κ|Add 702 cents to κ to get λ|Add 702 cents to λ to get μ`)

Shown horizontally, here’s where we have ended up.

**Demo:** [More evenness](https://fakestory.music/demos/number-line/?fifths=12&gaps=1&title=More%20evenness) (number-line: `fifths=12`, `gaps=1`)

Wow, so now our gap sizes are only 90 and 114 cents. That’s *almost* completely equal! A 12-tone scale with roughly equal spacing is what we call the *chromatic scale*, and it’s the basis of Western music for the past few hundred years. This is where we get 12 keys per octave on the piano.

The basic unit of the chromatic scale is the semitone, which represents one step in the chromatic scale, ignoring for now the fact that the semitones are not uniform in size.

### The chromatic circle of fifths

If we terminate the process of Pythagorean tuning after generating 12 notes, we get the familiar circle of fifths (it will look more familiar later on, when we start using the standard note names).

**Demo:** [The circle of fifths](https://fakestory.music/demos/circle-of-fifths/?size=12&title=The%20circle%20of%20fifths) (circle-of-fifths: `size=12`)

Note again that the final gap is smaller than the others[^b5c69ad9].

[^b5c69ad9]: This was historically called the *wolf fifth*, because it sounds like an out-of-tune perfect fifth. The difference between the wolf fifth and a perfectly tuned perfect fifth is called the *Pythagorean comma*.

**Demo:** [The chromatic fifths](https://fakestory.music/demos/note-buttons/?label=cents&buttons=%CE%B11,%CE%B21|%CE%B81,%CE%B91|%CE%B31,%CE%B41|%CE%BA1,%CE%BB1|%CE%B51,%CE%B61|%CE%BC1,%CE%B12|%CE%B71,%CE%B82|%CE%B21,%CE%B32|%CE%B91,%CE%BA2|%CE%B41,%CE%B52|%CE%BB1,%CE%BC2|%CE%B61,%CE%B72&title=The%20chromatic%20fifths) (note-buttons: `label=cents`, `buttons=α1,β1|θ1,ι1|γ1,δ1|κ1,λ1|ε1,ζ1|μ1,α2|η1,θ2|β1,γ2|ι1,κ2|δ1,ε2|λ1,μ2|ζ1,η2`)

People do compose music using the full chromatic scale[^685d73fd], without reservations, but not that often. It is complex and cumbersome to write music that treats all 12 tones as equals, at all times. In practice, it is much more common to use more manageable scales[^efe28878], like the diatonic or pentatonic scales, at any one time. The idea of *key* in music is effectively the selection of a smaller scale out of the chromatic scale for a song or section of a song. I would argue that for most music, the chromatic scale is better thought of as a gamut than a proper scale.

[^685d73fd]: There’s an interesting point to be made that composers have always been interested in the full 12-tone scale, before and after the advent of tonality.
[^efe28878]: Many different cultures independently developed the pentatonic and diatonic scales. It’s extremely likely that [the chromatic scale was independently discovered many times](https://en.wikipedia.org/wiki/Chromatic_scale#Non-Western_cultures), too. But the Western musical world is unique in incorporating the chromatic scale into the core of its musical theory, as the “parent” scale of many pentatonic and diatonic scales. Some non-expert research on my part indicates that there was a brief period where the chromatic scale had caught on (e.g. [the works of Carlo Gesualdo](https://en.wikipedia.org/wiki/Carlo_Gesualdo)), but major/minor tonality had not yet emerged. I believe major/minor tonality is what really made the chromatic scale stick.

Lastly, I want to note that even though the pentatonic and diatonic scales are the predecessors of the chromatic scale, it’s possible (and common) to pick other subsets of the full 12 tones as the scale for a piece of music.

### Pushing our luck

We don’t have to stop at 12 tones, so just to see what happens, let’s take this process one more step.

**Demo:** [Adding a 13th note](https://fakestory.music/demos/scale-generator/?size=12&max=13&table=notes&captions=Start%20with%20the%20twelve%20chromatic%20notes,%20%CE%B1%20to%20%CE%BC%7CAdd%20702%20cents%20to%20%CE%BC%20to%20get%20%CE%BD&title=Adding%20a%2013th%20note) (scale-generator: `size=12`, `max=13`, `table=notes`, `captions=Start with the twelve chromatic notes, α to μ|Add 702 cents to μ to get ν`)

Our new note ν1 is a very small distance from α1.

**Demo:** [Almost the same note](https://fakestory.music/demos/note-buttons/?buttons=%CE%B11%7C%CE%BD1&title=Almost%20the%20same%20note) (note-buttons: `buttons=α1|ν1`)

These aren’t exactly the same sound, but they are close enough that it is reasonable to consider these notes to be the same, and stop at 12 notes. And as we’ll see, stopping at 12 tones leaves us with convenient properties.

### Separating scale from tuning

Let’s shift how we define the diatonic scale from a specific series of gaps, measured in pitch distance, to a series of steps, which we define as half or whole steps. 

**Demo:** [change-in-perspective](https://fakestory.music/demos/change-in-perspective/) (change-in-perspective)

We now can think of the diatonic scale as existing independently of exact tuning. It is a diatonic scale if:

- It fits in an octave
- It has whole steps that are roughly twice as big as its half steps
- It follows the pattern whole-whole-whole-half-whole-whole-half, or any of the 6 rotations of that pattern.

### Integrating the diatonic and chromatic scales

The roughly equal spacing of the chromatic scale’s notes differentiates it from the diatonic scale, and now that we are thinking of the diatonic scale in terms of steps, we can shift it around to start on any of the 12 chromatic notes.

Previously, we used α as the starting note for generating *both* the diatonic and chromatic scales, with the chromatic scale being the extension of the diatonic scale to 12 tones. Now, we’ll keep α as the base tone of the chromatic scale, but shift the note used to start the diatonic scale. The chromatic scale’s steps aren’t uniform, but we will ignore this and consider them all to be an interchangeable “chromatic step”. We can map the diatonic half step to any chromatic step and the diatonic whole step to two consecutive chromatic steps. Now we can shift our diatonic scale to any of the 12 chromatic scale notes.

**Demo:** [Shifting the diatonic scale](https://fakestory.music/demos/scale-generator/?size=12&modes=1&diatonic=lydian&anchor=fixed&title=Shifting%20the%20diatonic%20scale) (scale-generator: `size=12`, `modes=1`, `diatonic=lydian`, `anchor=fixed`)

You can see on the right that some of the diatonic notes deviate from their normal positions.

For a slightly different perspective, we could keep the diatonic scale starting note fixed to our <dynamic-content expr="base tone">200Hz</dynamic-content> base frequency and shift the chromatic scale underneath it.

**Demo:** [The diatonic scale on any note](https://fakestory.music/demos/scale-generator/?size=12&modes=1&pinned=1&diatonic=lydian&title=The%20diatonic%20scale%20on%20any%20note) (scale-generator: `size=12`, `modes=1`, `pinned=1`, `diatonic=lydian`)

Just to call out what we’re doing here, we’re shifting the chromatic scale around so that any of its 12 notes can be anchored at our <dynamic-content expr="base tone">200Hz</dynamic-content> base frequency. Then, we are mapping the diatonic steps to the other chromatic notes.

Finally, for full freedom, you can play with both types of shift in this demo.

**Demo:** [Shifting the scales](https://fakestory.music/demos/scale-generator/?size=12&modes=1&diatonic=lydian&anchor=1&title=Shifting%20the%20scales) (scale-generator: `size=12`, `modes=1`, `diatonic=lydian`, `anchor=1`)

We have redefined the diatonic scale as a specific way of dividing an octave into half and whole steps, where the exact sizes of those steps are determined separately—in this case, by the chromatic scale that is produced by 12 steps of Pythagorean tuning. Later on, we will look at other tunings of the chromatic scale, which can similarly be liberated from Pythagorean tuning.

### Transposition

The ability to produce variants of the diatonic scale on any of the chromatic scale notes unlocks *transposition*, which is the shifting of a song to a different starting note than it was originally written in. Maybe this is to move it to a better range for a vocalist, or to be easier to play on a particular instrument.

The song Joy to the World hits every note in the diatonic scale. You can hear how it sounds when it is transposed to be played in a diatonic scale based on a different note than α.

**Demo:** [Joy to the World, in every key](https://fakestory.music/demos/scale-generator/?size=12&modes=1&turn=0&diatonic=lydian&scale=0&tune=joy-to-the-world&title=Joy%20to%20the%20World,%20in%20every%20key) (scale-generator: `size=12`, `modes=1`, `turn=0`, `diatonic=lydian`, `scale=0`, `tune=joy-to-the-world`)

If you have a keen ear you may note that the song sounds slightly different in each tuning, which isn’t great. This may be a little more obvious if, instead of transposing the song, we play it over a retuned diatonic scale.

**Demo:** [Joy to the World, at the same pitch](https://fakestory.music/demos/scale-generator/?size=12&modes=1&pinned=1&diatonic=lydian&scale=0&tune=joy-to-the-world&title=Joy%20to%20the%20World,%20at%20the%20same%20pitch) (scale-generator: `size=12`, `modes=1`, `pinned=1`, `diatonic=lydian`, `scale=0`, `tune=joy-to-the-world`)

Ideally, we don’t want music to sound “differently tuned” when we transpose it. Later on, we will see a compromise to address this.

But to my ear, the difference is still pretty subtle. To me, this is because our demo is of a single note melody. At this point in our story, we haven’t dealt much with harmony. I would argue that tuning began to matter more as musicians became more focused on harmony.

### Beyond the chromatic scale

Now that we’ve covered this process in exhaustive detail, here’s a demo that will let you play with generating Pythagorean scales of any size, which will help us see why 12 tones is special. Notice at what points it feels like the circle is evenly divided. Play around with different scale sizes.

**Demo:** [The ever-tightening circle](https://fakestory.music/demos/scale-generator/?size=12&title=The%20ever-tightening%20circle) (scale-generator: `size=12`)

We can see here that stacking our perfect fifths gives us an ever more packed octave, and all of the most interesting stopping points happen when:

- the biggest gap size shrinks compared to the previous scale size, and 
- there are only two different gap sizes. 

After 12 tones, you have to go all the way to 17 to get to the next point of only having 2 gap sizes, but the improvement in the largest gap size is only 24 cents. We would have to go all the way to 29 tones to eliminate all 90 cent gaps. The 13th tone introduces a gap of 23 cents, but if we wanted every gap to be at most that size, we’d have to make it all the way up to 53 tones!

We’re in ridiculous territory now. It would be really challenging to design instruments that can divide the octave into more than 12 notes. Although, as you might imagine, there are musicians who have experimented with larger scales.

Hopefully this illustrates how special the 12 tone scale is, in terms of how evenly it splits the octave. To me, this makes a pretty convincing case for why the 12-tone chromatic scale became the pitch collection from which we build other scales.

But what if I told you that the perfect fifth isn’t the only interesting interval? Letting go of the need to generate scales *only* by perfect fifths opens up a whole new world of possibilities. If you are eager to get to that, you can [skip to part 5](/p/965fc5b8e2dc4c979ee582f68d17c408#a4e2c6635bba40a893ca689cd1adcc6f). Otherwise, next up, we will explore notation.

---

## Part 5: Notation

*The story of our music nomenclature.*

One of the major features of our musical system is its peculiar terminology. As explained in previous sections, the key feature of our musical system is the idea of overlaying a diatonic scale on a chromatic scale, and our system of notation exists to describe notes in terms of both of these scales at the same time.

### Snap back to reality

We are ready to connect up the concepts we have been discussing with standard notation. We have spent a lot of time operating in our own musical language with Greek letters, because I haven’t wanted to confuse things with the more familiar note system. But now would be a good time to check in on how this all connects up..

Our notation system uses 7 letters, to match the number of notes in the diatonic scale. One option would have been to call our base note A, generate the next 6 notes, order them, and then name them alphabetically. Instead, it was decided[^8451828f] to take the 7 note scale, label the 3rd note as A, and proceed from there. Our base note ends up being F. 

[^8451828f]: The reasons for this are very obscure, but if you really want to know, check out [this video](https://www.youtube.com/watch?v=5B_5N2M7SXQ).

**Demo:** [diatonic-names](https://fakestory.music/demos/diatonic-names/) (diatonic-names)

This gives us our familiar naming that we see on a keyboard or staff.

![A keyboard with an octave of notes labeled from one A to the A one octave higher](images/1075fa8ff6f580308c0bd06c9bbaba94.png)

*A keyboard with an octave of notes labeled from one A to the A one octave higher*

![The note names map to the lines and spaces on a musical staff. In the bass clef, this lays out particularly nicely, with A as the bottom space and G as the top space.](images/16a5fa8ff6f58077a7e0ce262d59d5e0.png)

*The note names map to the lines and spaces on a musical staff. In the bass clef, this lays out particularly nicely, with A as the bottom space and G as the top space.*

For the purposes of our project, it is still useful to consider $\alpha_1$ / $F$ to be the our starting note.

### Standard tuning

Now that we have aligned our system with the standard note names, we should adopt the standard tuning that most music uses, which is the A440 standard[^f26842a6]. In this standard, the A above middle-C is tuned to 440Hz. This is above our home octave, so to match this, we can equate ε1 to the A below middle-C and set its base frequency to 220Hz. If you select this setting, all demos will retune relative to this.

[^f26842a6]: Tuning A4 to 440Hz is an arbitrary convention adopted by most orchestras and tuners. There are claims that we should use other standards, like A432, but I reject this as pseudoscience.

**Demo:** [base-tone](https://fakestory.music/demos/base-tone/) (base-tone)

### Thinking in steps

It will be useful to adopt a new perspective on distance between notes in a given scale, which is to measure how many scale steps the notes span. Up to this point, pitch distance has been our usual perspective on relationships between pitches. This is most useful for thinking about how we build increasingly large collections of pitches. But now that we have reached a stopping point at 12, we will see that the steps perspective is what underlies music notation. 

For example, let's take notes A to E from our scale above, a perfect fifth apart. The note names foreground the diatonic perspective as does the “perfect fifth” terminology. 

We can also see that this interval spans 8 chromatic steps.

Counting diatonic and chromatic steps at the same time will be important for understanding the following sections.

### Intervals of the diatonic scale

In addition to a naming scheme for individual pitches, our system of music notation has a name for every combination of two pitches, which is called an *interval*. An interval name has two parts: the *interval number* and *interval quality.*

- The interval number is the number of diatonic note names spanned by the two notes, regardless of accidentals. The intervals of 1st and 8th are better known as unison and octave.
- The interval quality nails down the exact chromatic distance.

The best way to understand this is to start with the 49 possible intervals of the diatonic scale. The diatonic scale has two step sizes, and it happens that every diatonic interval appears in two possible sizes, depending on the bottom note. For the 2nds, 3rds, 6ths, and 7ths, we call the two variants minor and major, from the Latin words for small and big. As we have seen elsewhere, six of the 5ths in the diatonic scale are called perfect, because they are the 5ths used to generate the scale. That leaves the 4ths, and before we talk about that, let's discuss inversions.

If we swap the bottom note for the top note, notice that 2nds ↔7ths, 3rds ↔6ths, and 4ths ↔5ths. Notice also that the interval qualities also flip minor ↔major, diminished ↔augmented. The perfect quality maps back to itself.

So, we have six perfect 4ths to go with our six perfect 5ths, and one augmented 4th to go with our diminished 5th.

**Demo:** [diatonic-interval-names](https://fakestory.music/demos/diatonic-interval-names/?picker=dial) (diatonic-interval-names: `picker=dial`)

This is a complicated demo, so I want to point out some things you might not notice right away:

- Diatonic intervals are named by the number of note names spanned, rather than the number of steps taken. This is represented by the arc outside the octave circle.
- When describing the chromatic width of an interval, it is more common to cite the number of steps taken. This is represented by the arcs inside the octave circle.
- Press the swap button to produce the inversion of an interval.

### The sharps

When we extend our diatonic scale to the chromatic scale, we need names for the new notes. Since most of our music is mostly diatonic, it is useful to limit ourselves to the 7 note names. The solution is to create additional notation for the notes that sit in the middle of those bigger gaps of the diatonic scale. That way, the main diatonic notes are still foregrounded, so to speak.

Let’s review our diatonic fifths, but this time, we’ll label them with standard note names. 

**Demo:** [Diatonic fifths, standard naming](https://fakestory.music/demos/interval-lines/?names=standard&title=Diatonic%20fifths%2C%20standard%20naming) (interval-lines: `names=standard`)

Notice that every fifth counts upward by 4 letter names. As we extend our collection of notes, we are going to keep this convention. In the diatonic scale, our 7th note is $B$ and the fifth from $B$ back to $F$ is a diminished fifth. When we extend our collection to an 8th note, $B$ gets an actual perfect fifth, which sits 114 cents past $F$﻿ and 90 cents before $G$. We are going to keep the letter $F$ for this new note, but add a sharp symbol to denote that the note is above the original $F$. Following this convention to 12 notes, we end up with a total of 5 sharp notes.

**Demo:** [adding-sharps](https://fakestory.music/demos/adding-sharps/) (adding-sharps)

When we say $F$, it’s usually clear that we’re talking about our original $F$, but when we need to be specific, we call it $F$-natural ($F\natural$).

### Super sharp

We can continue our naming scheme beyond 12 notes. Our 12th note was A#. Notes 13 and 14 are E# and B#. On instruments limited to 12 notes in an octave, we typically equate E# to F and B# to C, a convention known as *enharmonic equivalence*.

Now, we’re out of note names to create sharp versions of. The solution is double sharps. The perfect fifth above B# needs to be four note letter ahead, which is F. This note It lands above F# (and in fact, above G). Note 15 is called F-double sharp, or F##. Hypothetically, we can keep going forever, increasing the numbers of sharps every time we wrap our note names back around to $F$.

**Demo:** [sharps-beyond-12](https://fakestory.music/demos/sharps-beyond-12/) (sharps-beyond-12)

### Spelling scales

By convention, whenever we spell out a diatonic scale, it is standard practice to use each letter name exactly once. Let's take the scale that runs from F to E and see how we name that scale as we shift it to start on other notes.

Double sharps often strike people as silly, but they exist so that we can preserve the “exactly seven letters” naming convention. Because each line and space on a musical staff corresponds to exactly one letter name, a diatonic scale will always step up by one line/space per note.

You can see that our double sharp notes are being mapped to their enharmonic equivalents, and so the scale we’re playing is in some sense not truly the same scale. But remember that when we shift the scale to start on a different note, we are already using slightly different gap sizes, so this is nothing new.

**Demo:** [scale-spelling](https://fakestory.music/demos/scale-spelling/) (scale-spelling)

### The flats

As you surely know, the other modifier is the flat, but if you’re under the impression that it is just another name for the sharp, that is not quite correct! Up to this point, we have been using the Pythagorean method to generate new notes by adding perfect fifths, but we can subtract, too.

We have established that $C$ is the perfect fifth of $F$. But what is $F$ the perfect fifth of? In other words, what comes *before* our base note?

If we *subtract* 702 cents from $F$ we get a note that falls between $A$ and $B$, 90 cents above $A$ and 114 cents below $B$. In our Greek naming scheme, let’s call it $\beta^-$, since we’ll be moving in the opposite direction from α. 

Let’s define this note in standard notation. Taking 4 letters away from F, we know that its diatonic name must be some kind of “B”. We call our new note B-flat (Bb), and the interval from Bb to F is a perfect fifth.

**Demo:** [adding-flats](https://fakestory.music/demos/adding-flats/) (adding-flats)

Using this tuning method, Bb is a distinct note from A#, 24 cents apart. That distance shouldn’t be surprising, because it’s the same distance by which the circle of fifths fails to close when you add a 13th step.

Now we have two alternative extensions of our diatonic scale to a chromatic scale, with a 24 cents difference for the chromatic notes. The standard solution is to pick one version of the scale and treat flats and sharps as alternative names for the same note. This is the same convention of enharmonic equivalence that we saw when we moved beyond 5 sharps.

**Demo:** [two-chromatic-scales](https://fakestory.music/demos/two-chromatic-scales/) (two-chromatic-scales)

### Intervals without borders

With sharps and flats giving us (theoretically) infinite note names, we need a corresponding way to name intervals between any two possible notes.

For the purpose of interval number, accidentals do not matter.

|   |   |   |   |   |
| --- | --- | --- | --- | --- |
|  |  | Upper note |  |  |
|  |  | Cb | C | C# |
| Base note | Ab | 3rd | 3rd | 3rd |
|  | A | 3rd | 3rd | 3rd |
|  | A# | 3rd | 3rd | 3rd |

The interval quality differentiates the intervals between notes that have the same name but different accidentals.

|   |   |   |   |   |
| --- | --- | --- | --- | --- |
|  |  | Upper note |  |  |
|  |  | Cb | C | C# |
| Base note | Ab | 3 chromatic steps<br>**minor 3rd** | 4 chromatic steps<br>**major 3rd** | 5 chromatic steps<br>**augmented 3rd** |
|  | A | 2 chromatic steps<br>**diminished 3rd** | 3 chromatic steps<br>**minor 3rd** | 4 chromatic steps<br>**major 3rd** |
|  | A# | 1 chromatic step<br>**double diminished 3rd** | 2 chromatic steps<br>**diminished 3rd** | 3 chromatic steps<br>**minor 3rd** |

Here, you can play with all of the possible intervals, well past the point of absurdity. The point here is not what's musically practical, but simply to fully understand the model. 

**Demo:** [interval-names](https://fakestory.music/demos/interval-names/?notes=C,G) (interval-names: `notes=C,G`)

### The many ways to measure pitches

If you’re paying close attention, you’ll note that I have just introduced two new notions of measurement for how pitches relate to each other, in addition to the two we already have. To review:

- Frequency describes the sound wave itself, and is most relevant when analyzing the overtones of tones.
- Pitch distance is a logarithmic scale that lets us use addition and subtraction to model intervals.
- We can talk about the number of chromatic steps apart two notes are, if they are chosen from the chromatic scale, considering the 90 and 114 cent gaps to be equivalent.
- If we are using a diatonic scale, we can talk about what step in the scale we are on[^bb9662e5], and those steps have different interval quality names based on how many chromatic steps they represent.

[^bb9662e5]: It’s worth calling out here that we’re indexing our steps starting with 1 for the first note, rather than talking about the difference between steps. So an interval of a fifth describes two pitches that are *four* steps apart*.* But when we talk about chromatic step distance, usually we start with 0 for the first note, and we number based on the number of steps apart two notes are.

In general, I hope you are noticing a theme that there are often different perspectives to think about related musical concepts, and it is really helpful to understand how those perspectives are connected. No one perspective is the best, it’s always situational. Frequency and pitch distance are on a continuous scale and can be used to discuss completely arbitrary pitch relationships. Chromatic steps and diatonic intervals are only meaningful when we’re working in those systems; but if we are, they are much closer to the musical context. We will use our new scalar perspectives heavily as we get into the topic of tonality.

---

## Part 6: Tonality

> 🚧 Coming soon

*The story of the origin of the major and minor system of tonality that characterizes Western music.*

We have made it pretty far only dealing in the perfect fifths of Pythagorean tuning, but in order to understand tonality, we have to break out of that straitjacket. We will go back to the drawing board and take a different perspective on how to get other pitches from a starting pitch. Then we’ll see how if we smash it together with the chromatic scale, we get something pretty weird, but also pretty special.

### More happy intervals

Going back to our system, any two adjacent pitches in our Pythagorean scale sound great together, but that’s less true when you combine other pitches.

(Insert demo of combinations)

For the next few sections, we’re going to deal in frequency ratios, but I promise, we’ll get back to cents soon.

As you recall, our happy interval, the perfect fifth, is defined by a 3:2 frequency ratio. And we have used that ratio repeatedly to generate the other notes in our scale. But there are other ratios we could be using to get other notes directly from α. Instead of 3:2, we could use 4:3, 5:4, or 6:5. These also sound very nice![^5c013087] 

[^5c013087]: These ratios of (n+1) : n are the ratios between adjacent harmonics in the [harmonic overtone series](https://en.wikipedia.org/wiki/Overtone).

The ratios are all found in the harmonic series.

I’m going to invent another notation here for this concept. If I write $α_1^{4:3}$, I’m referring to the note that is a 4:3 frequency ratio above $α_1$. Note that $α_1^{3:2}$ is the same as β, but most other ratios are not going to match notes from our old scheme[^9d792746].

[^9d792746]: To be specific, Pythagorean scales only have ratios that have factors of 2 or 3 in the numerator or denominator. 2 represents octave relationships and 3 represents perfect fifth relationships (technically, an octave plus a perfect fifth).

(Insert demo of ratios up to 9:8)

As it turns out, simple ratios between frequencies sound good, as long as the notes remain at least 25% of an octave apart. We’ll home in on 4:3 (498 cents), 5:4 (386 cents), and 6:5 (316 cents).

### Right under our nose

Looking at 4:3, 5:4, and 6:5, it turns out that 4:3 has been with us this whole time. As we know, β1 is a perfect fifth above α1, with a 3:2 relationship. α2, the next α above β1, is a 4:3 ratio to β1. This is no coincidence. α1 and α2 have a 2:1 relationship and 3/2 \* 4/3 = 2. 

We say that the 3:2 and 4:3 ratios are *inversions* of each other, because when multiplied together, they equal 2. We can actually see the 4:3 ratio everywhere in our [interval chart](/965fc5b8e2dc4c979ee582f68d17c408#c7e3d93f531240378936140ee20e6901), anywhere there are two large gaps and a small gap. It is the *perfect fourth*.

One way to look at this is that α and β have *one relationship*, which has two nearly equivalent names, perfect fifth or perfect fourth. The only difference is which note is first.

It is pretty common to stack one perfect fifth and one perfect fourth. Guitarists know these as “power chords”, and pianists often play these on their left hand:

$α_1$, $α_1^{3:2}$, and $α_1^{3:2 \rightarrow 4:3}$ (same as $α_2$)

$α_1$, $α_1^{4:3}$, and $α_1^{4:3 \rightarrow 3:2}$ (same as $α_2$)

Here, $α_1^{4:3 \rightarrow 3:2}$ means the note a 3:2 ratio above the note a 4:3 ratio above $α_1$, which, as we established above, is the exact same thing as $α_2$.

### The new intervals

Since it turns out the perfect fourth has been hiding in plain sight, we’ll turn our attention to the new ratios: 5:4 and 6:5, which are much more interesting. These two intervals are like fraternal twins: very closely related, but also, unique. For just a brief period, let’s call 5:4 our “north interval” and 6:5 our “south interval”, because they’re complementary to each other. Much in the same way the octave can be split a stacked perfect fourth and perfect fifth, the perfect fifth, our happy interval, can be split into a north interval and a south interval.  Mathematically, 5/4 \* 6/5 = 3/2. For this reason, one north interval and one south interval groups very well with the perfect fifth, similarly to the power chord in last section:

$α_1$, $α_1^{5:4}$, and $α_1^{5:4 \rightarrow 6:5}$ (same as $α_1^{3:2}$)

$α_1$, $α_1^{6:5}$, and $α_1^{6:5 \rightarrow 5:4}$ (same as  $α_1^{3:2}$)

The first of these 3-note grouping we call a *major chord*, and the second we call a *minor chord*, and they are the fundamental building blocks of tonal music.

It’s one thing to note that chords sound stable. This has been known since ancient history. But musical composition with chords didn’t really take off until that 1500s. Perhaps this is because once you have 3 notes playing at the same time, if you want to link chords together to make music that flows, you need to discover ways of doing it elegantly. And you need constraints to keep things from getting out of hand.

### Reintroducing the thirds

As it turns out, our old friend, the diatonic scale is pretty close to what we need. Let’s revisit our diatonic mode starting on A.

|   |   |   |   |   |   |   |   |   |   |   |   |   |   |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| # of chromatic steps from tonic | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| Starting note and degree | A |  | B | C |  | D |  | E | F |  | G |  | A |
| Interval from tonic | P1 |  | M2 | m3 |  | P4 |  | P5 | m6 |  | m7 |  | P8 |
| Cents from tonic | 0 |  | 204 | 294 |  | 498 |  | 702 | 892 |  | 1096 |  | 1200 |
| Gap from previous | 204 |  | 204 | 90 |  | 204 |  | 204 | 90 |  | 204 |  | 204 |

We already know that the 3:2 interval of 702 cents is exactly represented in the diatonic scale, because it was the interval we used to generate the diatonic scale in the first place! Likewise, the perfect fourth is also well represented.

Recall that a 5:4 north interval is 386 cents. That’s not so far off from the major third gap from C to E, F to A, or G to B, which are all 408 cents.

The 6:5 south interval is 316 cents. That’s not so far off from the minor third gap from A to C, B to D, D to F, and E to G, which are all 294 cents.

For this reason, the musical name for the north interval is the *just* or *pure major third*[^82b543d6]*.* Likewise, the south interval is known as the *pure* (or *just*) *minor third*. By contrast, the 408 cent and 294 cent intervals are the *Pythagorean major third* and *Pythagorean minor third*, respectively. 

[^82b543d6]: There’s a bit of a contradiction here that took me years to put my finger on. The idea of calling an interval a “third” only makes sense in the context of the diatonic scale, which is created by stacking perfect fifths. So when we say “pure” major third, it is noting that the interval is a harmonically ideal 5:4 ratio, but it actually deviates from the original definition of the major third.

By comparison, here is what the major and minor chords sound like with just vs. Pythagorean chords:

(insert demo)

For now, we’ll stick with using the Pythagorean versions, but we will revisit this later.

### The world of chords

A core feature of diatonic music is the use of chords built with major and minor thirds, which are called *tertian chords*[^54204d53]. These are the most familiar 3-note (*triad*) and 4-note (*tetrad*) chords of tonal music. These chords are built simply by skipping notes in a diatonic scale.

[^54204d53]: Meaning related to “3”, as in intervals of thirds. <br><br>There are other approaches, such as [quartal harmony](https://en.wikipedia.org/wiki/Quartal_and_quintal_harmony), which is the approach of stacking perfect fourths or perfect fifths to make chords, and composing predominantly with those chords.

We’ll focus on the triads. The bottom note is called the *root.* The middle and top notes are called the third and the fifth of the chord, because of the intervals they form. Let’s take a slightly different look at our diatonic scale and the chords we can get from it:

|   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Chromatic steps | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 |
| Starting note and degree | A |  | B | C |  | D |  | E | F |  | G |  | A |  | B | C |  | D |
| A-minor<br>Interval from root<br>Interval from prev | A |  |  | C m3 |  |  |  | E P5 M3 |  |  |  |  |  |  |  |  |  |  |
| B-diminished |  |  | B |  |  | D m3 |  |  | F m3 d5 |  |  |  |  |  |  |  |  |  |
| C-major |  |  |  | C |  |  |  | E M3 |  |  | G P5 m3 |  |  |  |  |  |  |  |
| D-minor |  |  |  |  |  | D |  |  | F m3 |  |  |  | A P5 M3 |  |  |  |  |  |
| E-minor |  |  |  |  |  |  |  | E |  |  | G m3 |  |  |  | B P5 M3 |  |  |  |
| F-major |  |  |  |  |  |  |  |  | F |  |  |  | A M3 |  |  | C P5 m3 |  |  |
| G-major |  |  |  |  |  |  |  |  |  |  | G |  |  |  | B M3 |  |  | D P5 m3 |

Notice is that 6 out of our 7 chords have a perfect fifth, between their first and fifth note, giving us 3 major chords and 3 minor chords to choose from.

**Now, we can really see what makes the diatonic scale so special**

- The diatonic scale is the first scale we get from stacking 3:2 ratios that has no gap much bigger than 200 cents. This is really nice for writing melodies.
- All of the thirds in the diatonic scale are major or minor thirds, which correspond to the 5:4 and 6:5 ratios that work well.
- When we form triads by stacking consecutive thirds, 6 out of 7 triads that have perfect fifths and form major or minor chords.
- Being limited to 7 notes keeps complexity under control.

There are many other scales that can be built besides the diatonic scale, but no other scale is quite so optimal for these things, which turn out to be really useful for writing music.

### Keys and modes

When a particular note of the diatonic scale is chosen as the focal point, music in that scale gains a certain “vibe”. On a basic level, it’s the idea that if you’re writing music using a scale, you usually have one note that is the “home” note of the piece. It’s called the *tonic* and it defines the key of a piece. The key *also* specifies a particular scale. 

The uneveness of the diatonic scale is one of its most interesting features. Because the diatonic scale has different gap sizes, it sounds different which of these notes is picked to be the tonic.

To put a finer point on it, although we built our diatonic scale starting from α1,  *musically,* there’s no reason α1 has to be the focal point of a piece. As we saw with the pentatonic scale, picking any of the other 6 notes as the tonic results in different vibes. 

**Demo:** [Diatonic modes](https://fakestory.music/demos/scale-generator/?size=7&modes=1&pinned=1&title=Diatonic%20modes) (scale-generator: `size=7`, `modes=1`, `pinned=1`)

Note that when you shift the scale to have β as our base note, it plays the major scale we’re all familiar with.

### Tournament of the Modes

The sequence of large and small gaps between notes in the diatonic scale is what makes the scale special, and we have also discussed how composers can choose any of the seven notes as their tonic note, depending on the vibe they are going for. In practice, some choices are far more common than others. Here are our contenders (including their standard names[^6502cd1d]):

[^6502cd1d]: There is a lot to be said about these Greek names for the modes. To keep it short, these names don’t actually refer to anything in Greek music.

|   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Chromatic step | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |  | Tonic chord | Name |
| Starting note | **A** |  | B | **C** |  | D |  | **E** | F |  | G |  |  | minor | Aeolian |
|  | **B** | C |  | **D** |  | E | **F** |  | G |  | A |  |  | diminished | Locrian |
|  | **C** |  | D |  | **E** | F |  | **G** |  | A |  | B |  | major | Ionian |
|  | **D** |  | E | **F** |  | G |  | **A** |  | B | C |  |  | minor | Dorian |
|  | **E** | F |  | **G** |  | A |  | **B** | C |  | D |  |  | minor | Phrygian |
|  | **F** |  | G |  | **A** |  | B | **C** |  | D |  | E |  | major  | Lydian |
|  | **G** |  | A |  | **B** | C |  | **D** |  | E | F |  |  | major | Mixolydian |

As mentioned in an earlier section, the starting note is called the *tonic* of the scale. The chord with the tonic as its root is the tonic chord. I have highlighted the notes in the tonic chord of each mode.

One row sticks out like a sore thumb. The mode starting with B has a diminished tonic chord. That chord lacks our beautiful perfect fifth. Not a great look. This mode is, by far, the least frequently used diatonic mode.

(you are the weakest link)

The remaining 6 modes are divided evenly into 3 with minor tonic chords and 3 with major tonic chords. This divides the group into two very distinct vibes, with the minor ones sounding more solemn and the major ones sounding more joyful, roughly speaking. We like sad and happy songs, so this is not a problem.

Within each of these groups of 3 modes, one is the most common, becoming known and widely used as our our major and minor scales.

### The major scale

We have 3 major-ish modes, the ones starting on C, F, and G. The one based on C is, by far, the most common, and it is our familiar *major scale*. 

Why this is has to do with what works for melody writing. The diatonic scale has big gaps and small gaps. Melodies tend to move in steps along the scale, with periodic larger movements. The most characteristic tones of the major-ish modes are the tonic and 3rd tones. The tonic is important for obvious reasons. The third is important because it establishes the “major” vibe. The 5th tone is also very, very important, but being a perfect interval it belong to both major and minor chords, so it doesn’t contribute to the “major” personality of the mode.

The major scale is unique in having one tone (B) a small gap *below* the tonic (C), and one tone (F) a small gap *above* the 3rd tone (E). Incidentally, that B-F gap is that one weird diminished fifth in the diatonic scale, which otherwise has perfect fifths. This creates the opportunity for chord progressions that set up tension by holding a B and F, and then resolving the tension by closing that interval to the stability of C and E in the tonic chord.  This small idea is the basis of our entire system of harmony!

The other contenders for leader of the major-ish modes, F and G, do not have this characteristic and do not lend themselves to the same sort of emphatic tension-and-release. There is a lot more that could be said about this, but to me, this is the essence of why the mode starting on C became the famous major scale.

### The minor scale

You probably already know that the mode starting with A is the familiar *natural minor scale*, our second most common scale, and the one we turn to when writing music to evoke sadder or darker emotions. You may also know that writing music in minor keys is also more complicated, often using the notes of what we call the harmonic and melodic minor scales. In other words, the mode starting with A i I am a lot less convinced that I can explain why the mode starting on A became our minor scale, instead of the other minor-ish modes.

I can make an argument for ruling out the mode starting on E. Let’s say that we generally want a scale that is good for the vibe that a minor tonic chord evokes. But we also want our minor scale to function very similarly to our major scale. In major chord progressions, the chord on the fifth degree of the scale is very important. In the mode starting on E, the chord for the 5th note in the scale is B-diminished, a chord that does not sound nice to linger on. Writing in this scale has to be approached very differently.

That narrows the debate down to modes A and D. At this point, I don’t think there’s a slam dunk answer for why the mode A became *the* minor scale. The most convincing argument to me is that the A mode has more contrast with the major scale, while still functioning similarly. Compared to the major scale, its 3rd, 6th, and 7th notes are flat. In the D mode, the 6th note in the scale is the same as the major scale, reducing the contrast.

It is unsatisfying, but I think we have to chalk this one up to historical convention. But, the identity of the natural minor scale is not so important, because it is commonplace to use notes outside the diatonic scale when writing minor music, anyway.

---

## Part 7: Tuning

> 🚧 Coming soon

*The story of how we converged on an equal division of the octave into 12 notes.*

The previous two parts establish an origin for the 12-tone chromatic scale and the system of major and minor tonality. In a way, these are two independent developments. The 12-tone chromatic scale comes from a sequence of fifths reaching a decent stopping point after 12 steps. The major and minor tonality system comes from the chordal harmony of major and minor thirds. 

But I have been intentionally ignoring some of the complexity the chromatic scale. It’s time to grapple that complexity on our way to the idea of equal temperament, which turned out to be the key to unlocking the full potential of the system.

### The many diatonic scales

Up to now, we’ve been zoomed into one specific diatonic scale in our chromatic scale: the one that has only natural notes. But there are 12 diatonic scales! In order to see the full significance of this, we have to reintroduce the actual pitch distances and I’ll include the Greek letter names for reference.

|   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Index | Greek letter name<br>Chromatic step Distance from base in cents<br>Chromatic step size in cents  | $\epsilon_1$<br>0<br>0<br><br>90 | <br>1  114<br><br>114 | 2 204<br><br>90 | 3 294<br><br>90 | 4 408<br><br>114 | 5 498<br><br>90 | 6 612<br><br>114 | 7 702<br><br>90 | 8 792<br><br>90 | 9 906<br><br>114 | 10 996<br><br>90 | 11 1110<br><br>114 |  | Gap sizes | Perfect fifth from tonic (major scale) | Perfect fifth from tonic (minor scale) |
| 1 | Diatonic note<br><br>Diatonic step size in cents | **A**  <br><br>204 |  | B<br><br>204 | **C** <br><br>90 |  | D <br><br>204 |  | E<br><br>204 | F<br><br>90 |  | G<br><br>204 |  |  | 90, 204 | 792 | 792 |
| 2 |  |  | A# Bb<br>204 |  | C <br><br>180 | **C# Db**<br>114 |  | D# Eb<br>204 |  | F<br><br>180 | F# Gb<br>114 |  | G# Ab<br>204 |  | 114, 180, 204 | 702 | 678 |
| 3 |  | A <br><br>204 |  | **B**<br><br>204 |  | C# Db<br>204 | **D** <br><br>90 |  | E<br><br>204 |  | F# Gb<br>204 | G<br><br>90 |  |  | 90, 204 | 702 | 702 |
| 4 |  |  | A# Bb<br>204 |  | **C** <br><br>180 |  | D <br><br>204 | **D# Eb**<br>114 |  | F<br><br>180 |  | G<br><br>204 | G# Ab<br>114 |  | 114, 180, 204 | 702 | 702 |
| 5 |  | A <br><br>90 |  | B<br><br>204 |  | **C# Db**<br>204 |  | D# Eb<br>204 | **E**<br><br>90 |  | F# Gb<br>204 |  | G# Ab<br>204 |  | 90, 204 | 702 | 702 |
| 6 |  | A <br><br>204 | A# Bb<br>114 |  | C <br><br>180 |  | **D** <br><br>204 |  | E<br><br>204 | **F**<br><br>90 |  | G<br><br>204 |  |  | 90, 114, 180, 204 | 702 | 702 |
| 7 |  |  | A# Bb<br>204 | B<br><br>90 |  | C# Db<br>204 |  | **D# Eb**<br>204 |  | F<br><br>180 | **F# Gb**<br>114 |  | G# Ab<br>204 |  | 90, 114, 180, 204 | 702 | 702 |
| 8 |  | A <br><br>204 |  | B<br><br>204 | C <br><br>90 |  | D <br><br>204 |  | **E**<br><br>204 |  | F# Gb<br>204 | **G**<br><br>90 |  |  | 90, 204 | 702 | 702 |
| 9 |  |  | A# Bb<br>204 |  | C <br><br>180 | C# Db<br>114 |  | D# Eb<br>204 |  | **F**<br><br>180 |  | G<br><br>204 | **G# Ab**<br>114 |  | 114, 180, 204 | 702 | 702 |
| 10 |  | **A** <br><br>90 |  | B<br><br>204 |  | C# Db<br>204 | D <br><br>90 |  | E<br><br>204 |  | **F# Gb**<br>204 |  | G# Ab<br>204 |  | 90, 204 | 702 | 702 |
| 11 |  | A <br><br>204 | **A# Bb**<br>114 |  | C <br><br>180 |  | D <br><br>204 | D# Eb<br>114 |  | F<br><br>180 |  | **G**<br><br>204 |  |  | 114, 180, 204 | 678 | 702 |
| 12 |  |  | A# Bb<br>204 | **B**<br><br>90 |  | C# Db<br>204 |  | D# Eb<br>204 | E<br><br>90 |  | F# Gb<br>204 |  | **G# Ab**<br>204 |  | 90, 204 | 702 | 702 |

To read this chart, you decide what mode or scale you want and what note you want to start on, then you count seven notes to the right, wrapping back around to the left side if you hit the right edge. To try to help with orienting to this table, for each diatonic sequence, the note that starts the minor scale is highlighted in orange and the note that starts the major scale is highlighted in green.

There’s one pretty big issue here — our chromatic scale built using Pythagorean tuning is only *nearly even.* This means that our 12 diatonic scales won’t have the same sequence of gap sizes. Our original scale has exactly two gap sizes: 90 and 204 cents. Some of our other scales now have a 114 cent small gap or a 180 cent large gap. Even worse, many of them have mixed gap sizes. This is a problem if you want to write music that has key changes or design instruments capable of playing in multiple keys.

We can achieve this by modifying (e.g. *tempering*) our perfect fifth just a tad from 702 cents to 700 cents, and then using the Pythagorean tuning method to build our chromatic scale. Now, our circle of fifths actually closes after 12 perfects upwards or downward from a base note! 

Two particularly problematic scales are the A#/Bb major and minor scales. That note is the final note in our Pythagorean 12-tone chromatic scale, $\eta_1$ . Recall that a true 702 cent perfect fifth from that note is 24 cents above $\alpha_2$, but we decided to say that was close enough. Well, realistically, it’s not really close enough. Actually, *all intervals* from A#/Bb is problematic in this way, *in all scales*. And this on top of the fact that our major and minor thirds are kind of far from the true 5:4 and 6:5 ratios led musicians to eventually converge on a better solution.

### Tuning systems

Let’s bring a whole bunch of threads together:

- We like diatonic scales and we like triads. 
- We like the ability to make music that transitions between different diatonic scales. 
- If we extend the diatonic scale to using Pythagorean 12 tones, we have a very close to even division of the octave, making it easy to get 12 slightly different diatonic scales.
- Our flats and sharps are a little off from each other in Pythagorean tuning
- Using other frequency ratios besides 3:2, we can get additional notes that give us better sounding triads. Pythagorean tuning approximates this, but has the problem of one note having bad interavals.

…However, 12 tones is plenty. Just because we can make more doesn’t mean we want to deal with more than 12 for any particular piece of music.

Although Pythagorean tuning gives us the idea of the 12-note chromatic scale, we can choose to modify it to optimize for different goals.  But I’ll say up front that *there is no best tuning system*. Every chosen system makes tradeoffs. You could have more notes than 12 to try to avoid some of the tradeoffs, but even that’s not a free lunch. For one thing, this makes an already complex system even more complex. Also, you lose the ability for a single note to serve multiple roles in a composition, which very useful.

### Retuning the chromatic scale

Let’s look at one alternative tuning system. We already learned that Pythagorean tuning has imperfect major and minor thirds in all keys and pitch with particularly bad intervals. But just because Pythagorean tuning is how we discovered the pentatonic, diatonic, and chromatic scales doesn’t mean we can’t modify it. One choice we could make is to make some intervals sound as good as possible, at the expense of others.

Say we want to optimize for A-major (A, B, C#, D, E, F#, G#) and A-minor (A, B, C, D, E, F, G) scales, and the triads of those scales. 

Recall that the best sounding intervals are called *just*, and they have simple frequency ratios. A system called *5-limit tuning* can be used to generate a bunch of possible notes for a scale with ratios that uses multiples of 2, 3, and 5[^d94193b6] in their numerators and denominators.

[^d94193b6]: Arguably, we could throw 7 in here, too. Maybe even 11. But 3 and 5 gives us more than enough options.

We didn’t talk about it much, but in ternian music, the tonic chord and the chords on the fourth and fifth diatonic note are the most important. So here, we’re talking about A-major (A, C#, E), A-minor (A, C, E), D-major (D, F#, A), D-minor (D, F, A), E-major (E, G#, B) and E-minor (E, G, B). This is 10 distinct notes, and if we tune these justly, that only leaves two more notes, A#/Bb and D#/Eb. Different choices could be made for these, but we won’t worry about it.

So here are a bunch of notes that have nice ratios from a base note. We’re going to stick with the choice of ε1 (aka A) for the base note, because it will help me make some other points.

|   |   |   |   |   |   |   |   |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ratio |  | Cents, from base note | Cents, from previous note | Ratio simplicity ranking | Pythagorean pitch | Include in new chromatic scale? | Cents, from previous note (new scale) |
| 1:1 | Unison | 0 |  | 1 | ε1 (A) | Yes (1) |  |
| 16:15 |  | 112 | 112 | 12 |  | Yes (2) | 112 |
| 10:9 |  | 182 | 70 | 10 |  |  |  |
| 9:8 | Perfect fifth + perfect fifth  | 204 | 22 | 9 | η1 (B) | Yes (3) | 92 |
| 32:27 | Pythagorean minor third | 294 | 90 | 14 | β1 (C) |  |  |
| 6:5 | Just minor third | 316 | 22 | 5 |  | Yes (4) | 112 |
| 5:4 | Just major third | 386 | 70 | 4 |  | Yes (5) | 70 |
|  | Pythagorean major third | 408 |  |  |  |  |  |
| 4:3 | Perfect fourth | 498 | 112 | 3 | δ1 (D) | Yes (6) | 112 |
| 45:32 |  | 590 | 92 | 15 |  | Yes (7) | 92 |
| 64:45 |  | 610 | 20 | 16 |  |  |  |
| 3:2 | Perfect fifth | 702 | 92 | 2 | ζ1 (E) | Yes (8) | 112 |
|  | Pythagorean minor sixth |  |  |  |  |  |  |
| 8:5 | Perfect fourth + just minor third | 814 | 112 | 7 |  | Yes (9) | 112 |
| 5:3 | Perfect fourth + just major third | 884 | 70 | 6 |  | Yes (10) | 70 |
| 128:81 | Pythagorean major sixth | 892 | 8 | 17 | α2 (F) |  |  |
| 16:9 |  | 996 | 104 | 13 | γ2 (G) |  |  |
| 9:5 | Perfect fifth + just minor third | 1018 | 22 | 8 |  | Yes (11) | 134 |
| 15:8 | Perfect fifth + just major third | 1088 | 112 | 11 |  | Yes (12) | 112 |
| 2:1 | Octave | 1200 | 112 | 1 | ε2 (A) | Yes (1, again) | 112 |

Some notes are the same as before: A, B, D, E. The thirds and sixths are different: C, C, G, and G#. 

This version of the chromatic scale is one example of what’s known as *just intonation*, which is the tuning of a scale to have some set of ideal frequency ratios. Note that there is no one single version of just intonation of the chromatic scale. As mentioned, there are a few different ways to tune A#/Bb and D#/Eb. But there are also valid alternatives for some of the other notes, depending on other intervals we might want to optimize. 

### Tough choices

Just intonation tunings have to make tradeoffs.

For example, right now, we optimized for A-major and A-minor. But we might also want to optimize for C-major and A-minor, as they are *relative scales*, meaning that they share the same 7 diatonic notes. This presents a challenge for us. The most important chords in the key of C-major are C-major (C, E, G), F-major (F, A, C), and G-major (G, B, D). One interval in these chords is concerning: the perfect fifth from G to D. In this just intonation tuning, it is 680 cents, which is short of the ideal 702 cent perfect fifth. This is a pretty glaring issue — it is *very* common to write music that uses relative keys. 

The crux of the matter is that we can’t have all of the following features at the same time:

- Just minor third from A to C
- Perfect fourth from A to D
- Perfect fifth from C to G
- Perfect fifth from G to D
- 12 pitches at fixed tunings

For this reason, it is uncommon[^0a90cf9e] to use just intonation tunings.

[^0a90cf9e]: This is true of situations where there are 12 fixed pitches. In contexts with instruments that don’t have fixed pitches, like string ensembles or a cappella choirs, pitches don’t have to be fixed. They can hit harmonies that are justly tuned, and no one will notice that the D in a D-major chord and the D in a G-major chord are slightly different, each tuned justly for chord of the moment.

As long as we are being forced to make some kind of tradeoffs in our tuning, let’s look at a compromise that 

### What about *exactly equal*?

Up until this point, we have been dealing with these divisions of the octave that produce gaps of roughly equal sizes. You might ask, what if we fudged it a bit and made the gaps completely equal? 100 cent spacing? That would certainly be easier to understand. 

A: 0 cents

E: 700 cents

B: 200 cents

F#: 900 cents

C#: 400 cents

G#: 1100 cents

D#: 600 cents

A#: 100 cents

Going backwards by perfect fifths from A, we have

A: 0 cents

D: 500 cents

G: 1000 cents

C: 300 cents

F: 800 cents

Bb: 100 cents

Eb: 600 cents

Ab: 1100 cents

Db: 400 cents

Gb: 900 cents

Putting these together, we have:

A: 0 cents

A#/Bb: 100 cents

B: 200 cents

C: 300 cents

C#/Db: 400 cents

D: 500 cents

D#/Eb: 600 cents

E: 700 cents

F: 800 cents

F#/Gb: 900 cents

G: 1000 cents

G#/Ab: 1100 cents

This is the **12-tone equally tempered scale**, which is how modern musicians most often tune the chromatic scale. In equal temperament, adjacent flats and sharps are completely equal. We’re not just picking one or the other to keep, they are identical. (This is a property called *enharmonic equivalence*, and it is a feature of equally tempered scales.)

Note that now, our major third is 400 cents and our minor third is 300 cents, compared to the just tunings of 386 cents and 316 cents and the Pythagorean tunings of 408 cents and 294 cents. So the minor third is closer to just and the major third is further.  Here’s the difference 

### What took ya so long?

Sounds great! What’s the cost?

- Compared to just intonation, we lose the best possible tuning of your chords that are near the base note of your scale.
- We lose the fact that different diatonic scales made from a 12-tone chromatic scale sound distinct. This is kind of the point, but occasionally, this distinctiveness of different scales has used been creatively.

Not so bad!

The 12-tone chromatic scale has been around for a few hundred years, but this idea of equal temperament has only been popular for half of that. The idea of adopting equal temperament as the standard was very contentious for long after the idea was well known. There are a couple reasons for this:

- It is hard to tune for 100 cent gaps. Pythagorean tuning is easier to do by ear, because two notes at exactly a 3/: ratio sound beautiful together. When you deviate from that, a little roughness is introduced. If you have every tuned guitar strings to each other, you have trained yourself to minimize this roughness. Until we could manufacture tuning forks and then electric tuners, it was complicated to build and tune instruments for equal temperament.
- There are better sounding tunings for highly diatonic music. Most music is built around the concepts that were developed for diatonic music, and chords don’t sound as pretty in equal temperament.

But composers eventually realized that equal temperament unlocked entirely new possibilities. In equal temperament, the sharp and flat versions of adjacent notes a whole step apart are *exactly the same*. That means that you can do some very cool tricks, like changing keys mid-song. This can be done in unequal tunings, too, but only at the cost of having some keys sound better than others. In 12-tet, you have 12 possible keys, which sound exactly the same, other than being shifted in pitch.

Globally, music is written in many different scales, and it turns out that the 12 tones of 12-tet are enough the we can do approximations of many of these other scales. We can play music from different cultures, and although it won’t sound as great as the original scales and tunings, it’s workable. But most importantly, we can borrow and blend styles within the same piece.

I believe that flexibility of equal temperament is the key to understanding how it came to be pervasive.

---

## Conclusion

Most of us are taught music theory from a standpoint that *presumes* equal temperament and a 12-tone chromatic scale. But the terminology is inherited from earlier phases of music history and practice, resulting in a confusing mashup. Most practicing musicians settle for an incomplete, intuitive understanding and move on with their lives. For those of us obsessed with “why”, we spend years following threads to down rabbit holes and arriving at false conclusions. The challenge of producing this project was to a tangled web of concepts, with millennia of historical baggage, and make it into something linear and simplified. 

In my research, it became clear to me that many of the elements of our music system are ancient. The pentatonic and diatonic scales have been invented independently many times over. Similarly, the idea of a 12-tone division of the octave was known to the ancient Greeks. But these coexisted with many, many other ideas. The Western tonal system represents a *filtering out* of ideas to create a small core system, and from that core sprouted the rich, confusing tapestry of Western music theory and practice. 

In particular, the Western tonal music system is defined by the acceptance of major and minor thirds as stable, consonant harmonies. This was the key to unlocking the development of the major and minor tonalities, and the eventual adoption of a key-neutral, 12-tone equal temperament tuning system.

Besides giving you a better understanding of tonal music theory, I also hope your curiosity is stoked for what lies outside of it. There’s so much to marvel at in the way our musical system works, but it should be clear that it is the result of a choices, limits, and tradeoffs. Especially in a world of electronic instruments, the constraints that produced our system don’t always apply.

---

## Review

With the full story told, we can directly address some of music’s most mystifying questions.

### How did we get this layered system of 7-tone diatonic scales and 12-tone chromatic scales?

The 7-tone diatonic scale is one of many possible scales. But it stands out by being pretty small, allowing for stepwise melodies without awkward gaps, and being good for harmonies with triads.

Most music is written in a way that sections are limited to small scales, but a 12-tone chromatic scale gives us the ability to shift between scales (diatonic and otherwise) within the same piece.

### What’s up with the pentatonic scale, often used for soloing?

The pentatonic scale is very versatile for writing 1 and 2-part melodies, without a lot of need for complex rules. The fact that it has no semitones makes it easy to avoid dissonances.

### What’s up with flats and sharps?

Flats and sharps give us ways to name notes in the chromatic scale, while continuing to keep the diatonic scale front-and-center. 

### Why do we have two names for the black keys, flat and sharp?

In many tunings, flat and sharp notes between diatonic scale notes aren’t the exact same tone. It’s only in 12-tone equal temperament that they are the same.

### Where did this concept of “major” and “minor” come from, which we apply to intervals, chords, and scales?

There are two types of triads in a diatonic scale that have a perfect fifth, distinguished by the interval between their root note and middle note when in root position. We call the one with the smaller gap minor and the one with the larger gap major. 

The terms were then reused to describe intervals and scales, in somewhat different senses.

### Why is our musical notation system the way it is?

Most of the music we listen to is mostly diatonic, and our musical notation system prioritizes being able to show diatonic music efficiently. The sharps and flats indicate where the notes are deviating from purely diatonic music.

### Why are there multiple intervals with the same size, like augmented fifth and minor sixth?

We tend to name our notes using the diatonic scale’s naming conventions, whether or not the music is strictly diatonic. Between any two named notes, the convention is to count the number of letters the interval spans to determine the interval size, and then the number of chromatic steps determines the interval quality. Based on choices of tuning, these intervals may or may not be exactly the same.

### Why does our most familiar scale, the major scale, start on “C”?

The short answer is that there’s no modern reason the major scale with an all-natural key signature starts on C. Musically speaking, it’s arbitrary. I’m sure that if it could be redone, we would call the tonic of that scale A.

Why that isn’t the case is a matter of pure history, going back to conventions established by the Greeks. [This video](https://www.youtube.com/watch?v=5B_5N2M7SXQ) is the best explanation of the history I have come across.

Note also that in other languages, [other naming systems are used](https://en.wikipedia.org/wiki/Solf%C3%A8ge#Fixed_do_solf%C3%A8ge). 

### Is Lydian special?

The Lydian mode is special because it is what you get when you use the base note of Pythagorean tuning as the root note of the diatonic scale. But I hope you can see how far our music system evolved from Pythagorean tuning. Lydian is one lens for approaching music composition, but there are many others.

Rather than starting from a position of seeing Lydian as a mathematical ideal for music composition, I have found it more useful to assume there must be reasons why musical artists have converged on the major scale as we know it, and that process is what ultimately led to the creation of this project.

---

## Further Reading

There’s so much I had to omit to keep this project on track that is worth further exploration:

- Acoustics and perception

  - Consonance and dissonance
- Music history

  - Greek music - tetrachords, the genus system, the greater perfect system
  - Medieval church modes
  - The interplay between music theories and compositional practice
- Music theory

  - Modes
  - Triads and tetrads
  - Atonality
  - Jazz scales
  - Melodic inversion
- Tuning

  - 7-limit tuning
- Bibliography highlights

  - A Geometry of Music: Harmony and Counterpoint in the Extended Common Practice
  - Tuning, Timbre, Spectrum, Scale
  - Temperament: The Idea That Solved Music’s Greatest Riddle
  - Tuning and Temperament: A Historical Study

## 📄 About the Fake Story of Music

Thank you for visiting! 

The Fake Story of Music is created by me, [Alan Johnson](https://acjay.com/). For some background on where this project came from, [check out the preface](https://acjay.com/the-fake-story-of-music-preface/).

All of the published text was typed by me, without use of AI.

On the other hand, I heavily used AI agents to build [the code](https://github.com/acjay/fakestory/) to realize my conceptual designs for [the demos](https://fakestory.music/demos/) and the website, itself.

[I would love to hear your thoughts and feedback](https://acjay.com/contact/#content)

### Acknowledgements

The Fake Story of Music has been a huge solo project, but it would not exist without the following people:

- My wife, Jen Zimmerman, for taking care of our family in every possible way in the time I have taken to build this passion project.
- My siblings, Brian Johnson and Dr. Chelsea Johnson Rabb, for reviewing my work over the years, encouraging me, and providing feedback that pushed me to think differently.
- My great friend and music buddy Lauren Feldstein Dalloro. Our long-running music chat first gave me the idea to put all my thoughts down.
- Prof. Dimitry Tymoczko, whose book, *A Geometry of Music*, was the first thing I read that I felt stopped at nothing to build a bridge between first principles and real-world music practice.
- Prof. William Sethares, whose book, *Tuning, Timbre, Spectrum, Scale*, opened my eyes to the ways in which other types of music systems are possible.
- The New York University Music Technology program, where I had the chance to learn about music and every adjacent field of study from experts and pioneers.

## 📄 Bibliography and influences

It is difficult to do a traditional reference section for this project because my goal is to build up our musical system from scratch, rather than attempting follow music history. Most of what I’m doing is connecting well known topics to math in my own way. But I would not have the knowledge or perspective that went into this project without the influence of so many other thinkers and their work.

This work also owes a massive debt to countless Wikipedia articles and online conversations.

### Bibliography

- Barbour, J. Murray. [*Tuning and Temperament: A Historical Survey*](https://store.doverpublications.com/products/9780486434063). Dover Publications.
- Boulanger, Richard, ed. [*The Csound Book: Perspectives in Software Synthesis, Sound Design, Signal Processing, and Programming*](https://mitpress.mit.edu/9780262522618/the-csound-book/). MIT Press, 2000.
- Boulanger, Richard, and Victor Lazzarini, eds. [*The Audio Programming Book*](https://mitpress.mit.edu/9780262014465/the-audio-programming-book/). MIT Press, 2010.
- Brent, Jeff, and Schell Barkley. [*Modalogy: Scales, Modes & Chords: The Primordial Building Blocks of Music*](https://www.halleonard.com/product/312274/modalogy). Hal Leonard.
- Burkholder, J. Peter, Donald Jay Grout, and Claude V. Palisca. [*A History of Western Music*](https://catalog.hathitrust.org/Record/005956569). 8th ed., W. W. Norton & Company, 2010.
- Chadabe, Joel. [*Electric Sound: The Past and Promise of Electronic Music*](https://books.google.com/books?id=eAwJAQAAMAAJ). Prentice Hall, 1997.
- Clendinning, Jane Piper, and Elizabeth West Marvin. [*The Musician’s Guide to Theory and Analysis*](https://find.library.upenn.edu/catalog/9935793863503681). W. W. Norton.
- Dodge, Charles, and Thomas A. Jerse. [*Computer Music: Synthesis, Composition, and Performance*](https://www.charlesames.net/references/DodgeAndJerse/computer-music.html). 2nd ed., Schirmer Books, 1997.
- Haluška, Ján. [*The Mathematical Theory of Tone Systems*](https://www.routledge.com/The-Mathematical-Theory-of-Tone-Systems/Haluska/p/book/9780367394707). CRC Press, 2004.
- Howard, David N. [*Sonic Alchemy: Visionary Music Producers and Their Maverick Recordings*](https://archive.org/details/sonicalchemyvisi0000howa/). Hal Leonard, 2004.
- Huron, David. [*Voice Leading: The Science behind a Musical Art*](https://mitpress.mit.edu/9780262537384/voice-leading/). MIT Press, 2016.
- Laitz, Steven G., and Christopher Bartlette. [*Graduate Review of Tonal Theory: A Recasting of Common-Practice Harmony, Form, and Counterpoint*](https://learninglink.oup.com/access/laitz-bartlette). Oxford University Press, 2010.
- Mitra, Sanjit K. [*Digital Signal Processing: A Computer-Based Approach*](https://highered.mheducation.com/sites/0073380490/index.html). McGraw-Hill.
- Sethares, William A. [*Tuning, Timbre, Spectrum, Scale*](https://link.springer.com/book/10.1007/b138848). 2nd ed., Springer, 2005.
- Slawson, Wayne. [*Sound Color*](https://www.nypl.org/research/research-catalog/bib/b10956907). University of California Press, 1985.
- Steiglitz, Ken. [*A Digital Signal Processing Primer: With Applications to Digital Audio and Computer Music*](https://obnb.uk/p12651257-a-dsp-primer-with-applications-to-digital-audio-and-computer-music). Addison-Wesley, 1996. Also cataloged as *A DSP Primer*.
- Tymoczko, Dmitri. [*A Geometry of Music: Harmony and Counterpoint in the Extended Common Practice*](https://dmitri.mycpanel.princeton.edu/geometry-of-music.html). Oxford University Press, 2011.
- Tymoczko, Dmitri. [*Tonality: An Owner’s Manual*](https://academic.oup.com/book/57582). Oxford University Press, 2023.
- Zölzer, Udo, ed. [*DAFX: Digital Audio Effects*](https://onlinelibrary.wiley.com/doi/book/10.1002/9781119991298). Wiley.

## Glossary

**happy interval**: Invented term for the difference between two notes that have a 3:2 ratio between their fundamental frequencies. Everywhere else but The Fake Story of Music call this a perfect fifth.

**octave**: An interval defined by a 2:1 frequency ratio between two tones. Octave is also used to describe the entire space of notes between two notes that are an octave apart.

**octave equivalence**: The idea that notes that are an octave apart are interchangeable.

**perfect fifth**: The gap between the first and fifth note of the diatonic scale. It’s actual size in frequency ratio or cents depends on the tuning scheme that is in effect. The perfect fifth of Pythagorean tuning or just intonation is a 3:2 frequency ratio, or 702 cents. The perfect fifth of 12-tone equal temperament is a $\sqrt[5]{12}$ frequency ratio, or 700 cents.

**pitch**: The sense of relative “highness” or “lowness” of a tone. This is determined by the tone’s fundamental frequency.

**Pythagorean tuning** (also: 3-limit tuning): A process of generating a collection of notes. The process starts with a base tone. The second tone is a 3:2 frequency ratio above the base tone. The third tone is a 3:2 frequency ratio above the second tone. Following this process to 5 notes yields the common pentatonic scale. 7 notes yields the diatonic scale (specifically in the Lydian mode). 12 notes yields the chromatic scale.

**scale**: A collection of pitches within an octave. A scale is defined by the gaps between its notes. The term can be used to describe a single series of pitches with a fixed starting pitch, or every possible rotation of a sequence of gaps. Sometimes the term *mode* is used for the first definition, and scale for the repeating sequence with no fixed starting note. We adopt this definition for The Fake Story of Music.
