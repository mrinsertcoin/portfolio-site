(()=>{
'use strict';
const $=id=>document.getElementById(id),deck=$('beat'),toggle=$('guideToggle'),card=$('guideCard');
const topics={
 faultline:'Shape a centered sub with pressure, sliding partials with shear, and rhythmic cracks with fissure. Duck makes room for the beat.',
 spatial:'Drag a channel around the listener. Elevation changes height. Orbit motion follows the tempo. Use headphones for binaural positioning.',
 fracture:'Strike concrete, steel, glass or rail. Impact controls force, Shards scatters debris, and Density adds more strikes.',
 parasite:'Turn Layer on and press Play to feed a selected channel through a resonant distortion and delay. Listen alone uses a test pulse.',
 rackFX:'Select a channel and chain up to three effects. Depth sets the character, Mix blends dry and processed audio, and the arrows reorder inserts.',
 poly:'Set independent lane lengths and hit probability. Write rhythm replaces the lane in both bars with evenly spaced pulses.',
 forge:'Choose a channel, load audio or resample a WAV, trim the selection and preview. Load onto the lane to play it from the grid.',
 timeline:'Select a target, then draw a curve. Engine X and Y follow your assigned axes. The curve spans two bars or the entire arrangement.',
 stems:'Record six channel WAVs plus engine and return buses into an aligned ZIP for your DAW.',
 stage:'Play a set with scene launches, channel mutes, effects and MIDI Learn. Existing scenes launch at the next bar.',
 vault:'Copy a loop link or fork a community cut into your draft. Public publishing requires a separate GitHub confirmation.',
 versionMerge:'Bring just one instrument, arrangement, automation or mix from the selected version into a new checkpoint.',
 versionA:'Audition the current draft loop at the project tempo.',versionB:'Audition the selected loop at the same tempo.',
 matrix:'Connect a track, spectrum band, engine axis or tempo wave to another parameter. Turn on the destination layer to hear it.',
 engines:'Play Exosphere, Abyss and Rift separately or layer them on the same beat.',
 abyss:'Shape a choir of bass pipes. The glowing pressure rings respond to its sound.',
 rift:'Break a source into overlapping grains and scatter them through stereo space.',
 abyssChord:'Change the ratios between the pipes. Timber stays harmonic, Bronze adds metallic partials and Bone adds close intervals.',
 riftChord:'Read each grain forward or backward, randomly switch directions with Scatter, or alternate them.',
 riftRoot:'Select a built-in sound or return to your imported clip.',
 riftImport:'Load up to the first three seconds of an audio file. The mono clip stays in this project and its exports.',
 riftTake:'Use the first three seconds of your most recent studio WAV. Record a take before using this.',
 riftFreeze:'Hold the current scan position while the grain cloud keeps moving. Turn off to scan again.',
 exo:'Layer a continuously evolving five-voice synth over a loop.',
 exoOrb:'Tap or drag to play. Assign X and Y below the display. Arrow keys move the point, Home centers it. Dragging pauses Orbit and any playing path. In Morph mode the four corners blend stored sounds.',
 exoGenerate:'Create and audition a random patch. Keeps Level steady. During playback this enables Layer. Undo brings the previous patch back.',
 exoListen:'Audition the texture alone until you stop or leave Engines. During playback use Layer instead.',
 exoLayer:'Include this texture in playback, scenes and recordings. While stopped, Listen works independently.',
 exoOrbit:'Move the sound automatically around your chosen point. Drag to take control again.',
 exoRoot:'Tune the lowest voice. Try the same note as your bass or a fifth above it.',
 exoChord:'Set the intervals between five voices. Open fifths sound spacious, Dissonant adds tension.',
 exoPreset:'Play one of four starting sounds at the current level. Custom indicates a generated or edited patch.',
 exoDrift:'Detune individual voices slowly for a shifting chorus.',
 exoAir:'Blend filtered wind noise into the tonal voices.',
 exoSpeed:'Adjust how quickly the point orbits and the voices drift and pan.',
 exoWidth:'Spread the voices across the stereo field. Zero centers them.',
 exoSpace:'Send more of the sound into a long stereo reverb.',
 exoEcho:'Increase the strength and duration of the repeating echoes.',
 exoSwell:'Set how gradually the sound fades in and out when switched.',
 exoLevel:'Balance the entire texture against the drums and bass.',
 simple:'Start with a groove, then tap a square to add or remove a hit. Your Advanced settings keep playing.',
 advanced:'Open the full studio. Switch workspaces without losing your pattern.',
 pattern:'Program rhythms, draw notes, generate variations or blend two grooves.',
 sound:'Choose instruments, tune samples, design your kick and shape its rumble.',
 perform:'Play the XY pad, launch scenes and record automation. Live effects and samples are shared here.',
 song:'Arrange copies of loops and scenes, export audio or save an editable project.',
 mix:'Balance each track, pan sounds and set delay sends. The master controls are below the channels.',
 edit:'One row per instrument. Sixteen steps make one bar. Try a kick on steps 1, 5, 9 and 13.',
 notes:'Draw a melody on one track. Columns are steps and rows are pitches from the selected scale.',
 generate:'Choose a style and create two bars. Lock any tracks you want to keep first.',
 dna:'Blend this pattern with another preset. Use Keep blend to commit before leaving this tool.',
 sounds:'Choose a track family, pick a sound and audition it. Tuning is in semitones, with 12 per octave.',
 kick:'Design a kick from scratch. Change the sub pitch, shape its attack and control how long it rings.',
 rum:'Turn the kick into a low, rolling echo. It ducks on every kick so the next attack stays clear.',
 scene:'Save eight snapshots in this browser. During playback a queued scene starts on the next bar.',
 auto:'Record filter, reverb and Live FX moves. They repeat in sync with the beat until you bypass them.',
 arrange:'Add copies of the loop or saved scenes. Each section keeps its own sounds, bar count and track mutes.',
 projects:'Save named copies locally or transfer editable projects between browsers with Export and Import.',
 play:'Start the current pattern from the beginning or stop playback. Use Play song for the complete timeline.',
 preset:'Load a groove and its saved edits. Each preset remembers its own pattern in this browser.',
 monitor:'Peak level across both output channels in dB relative to full scale. Closer to 0 means louder.',
 undo:'Step back through recent loop edits. The song timeline has its own Undo song edit button.',
 reset:'Restore the original preset and clear live effects. Use Undo to recover your last loop.',
 expand:'Fill the screen with Loop Studio. Use F to toggle or Escape to exit.',
 toVisual:'Open Motion Lab and drive its visuals with the current beat. Playback starts if needed.',
 scope:'The scrolling waveform shows recent output peaks from both channels. Taller peaks mean louder sounds.',
 capture:'Record the stereo output, including live effects. If already playing, recording starts on the next bar. Finish ends a take early.',
 lengthBars:'Choose 4, 8 or 16 bars, or Live for a performance up to three minutes.',
 takeInfo:'Shows the recorder status, progress and duration. Save the finished WAV before starting another take.',
 review:'Listen to the last recording. This pauses the live loop so you hear the recording alone.',
 downloadTake:'Download the last take as stereo WAV audio. Use Song → Projects for an editable backup.',
 tempo:'Beats per minute. Raise this to speed up playback. Four beats make one bar.',
 vol:'Overall output level for listening and recording. Lower it before auditioning a loud sound.',
 swing:'Delay alternate steps for a looser groove. Start around 10% and listen to the hats.',
 tone:'Master low-pass filter. Move left to soften highs across the whole mix, right to open it up.',
 echo:'Amount of delayed sound in the mix. Each channel’s Delay send sets how much feeds this effect.',
 position:'Current pattern and step. The moving mark in the grid follows playback.',
 noteLane:'Select the track to draw notes for. Its existing rhythm appears in the piano roll.',
 noteScale:'Select the intervals between pitch rows. Phrygian puts a tense half-step above the root.',
 riff:'Generate a short pitch motif for this bar. If the track is empty, it also adds a starter rhythm.',
 plain:'Remove drawn pitches for this track and bar. Keep the rhythm and track tuning.',
 editBar:'The bar currently being edited. Select A or B to work on one bar without automatic switching.',
 styleKit:'Pick the sound and rhythm palette for the next generated pattern.',
 createBeat:'Write fresh A and B patterns in the chosen style. Locked tracks and tempo stay in place.',
 vary:'Change unlocked rhythms in both bars. Undo brings back the previous variation.',
 feel:'Introduce small timing and level changes to unlocked instruments. The kick stays on the grid.',
 evolve:'Change one unlocked track every eight bars during playback. Turn off to keep the latest version.',
 fromDNA:'The original groove. Its tempo anchors the blend.',
 dnaMix:'Move toward the destination groove. Preview the changes, then keep or cancel them.',
 targetDNA:'Choose the second groove whose rhythm and sounds you want to bring in.',
 cancelDNA:'Discard the blend preview and return to the original pattern.',
 keepDNA:'Apply this blend to your current groove. Undo is available afterward.',
 instrument:'Choose which of the six track families to edit. The sound buttons below change with it.',
 soundNote:'The current sound and track, or the kick’s base frequency after tuning.',
 listen:'Hear one hit with the current tuning. An enabled custom kick overrides the regular kick voice.',
 flatPitch:'Reset global, track and sample tuning to zero. Drawn melodies remain intact.',
 transpose:'Shift the entire studio up or down in semitones, including the sample pads.',
 kickPower:'Switch between the synthesized kick and the original kick track without losing your settings.',
 kickType:'Choose a starting recipe. Sub cellar has a long deep tail, Hardgroove is shorter and Overload adds drive.',
 hearKick:'Audition the designed kick once, even when it is off in the pattern.',
 kickTrace:'The synthesized waveform. The left edge is the attack and the fading part is the tail.',
 rumPower:'Enable the kick’s parallel low-frequency reverb and delay. The kick must be audible.',
 xy:'Drag right to open the filter and up to add reverb. Arrow keys move the pad and Home resets it.',
 rise:'Build tension over four bars by thinning the low end and accelerating the snare. Press again to cancel.',
 drop:'End the build and repeats, reset the pad and clear Live FX. The full groove returns.',
 neutral:'Open the filter and turn down reverb without changing the other effects.',
 helpKeys:'Show the performance keyboard shortcuts. Close Help first to use them.',
 storeScene:'Select Store, then a slot to save your current sound, pattern, mix and automation. Confirm before overwriting.',
 deleteScene:'Choose a slot and confirm to clear it. Existing copies in a song stay intact.',
 cycle:'Length of the next automation pass. Choose one, two or four bars.',
 writeAuto:'Arm the next bar and move Filter, Reverb or Live FX. When the pass ends it loops automatically.',
 readAuto:'Bypass recorded moves without deleting them. Enable resumes them at the next bar.',
 clearAuto:'Remove this loop’s automation. Use Undo to restore it.',
 autoGraph:'Each column is a step. Orange shows filter position, lilac shows reverb and a white cap marks active effects.',
 songTime:'Total bars and estimated playback time at the current tempo.',
 songPlay:'Play all sections in order from the beginning. Stop returns you to the loop editor state.',
 songWav:'Record one pass of the arrangement in real time, up to three minutes. Keep this page active, then choose Save WAV.',
 cycleSong:'Repeat the whole arrangement after the final section. Song WAV still records one pass.',
 songSource:'Choose the current editor loop or a saved scene. Each added section is an independent copy.',
 addPart:'Append a four-bar copy of the selected source. You can change its name and length afterward.',
 quickSong:'Turn this loop into a 28-bar intro, groove, break, drop and outro by varying which tracks play.',
 undoSong:'Reverse the last timeline edit. This history is separate from pattern edits.',
 partName:'Rename the selected section, for example Breakdown or Second drop.',
 partLength:'Set how many bars this section plays before the next one begins.',
 earlier:'Move the selected section one place toward the start. You can also drag a card.',
 later:'Move the selected section one place toward the end. You can also drag a card.',
 copyPart:'Insert an independent copy after this section. Try removing the kick in the copy to make a break.',
 removePart:'Remove this section from the timeline. Undo song edit restores it.',
 editPart:'Copy the section into the loop editor. Make changes in Pattern or Sound, then return to update this section.',
 replacePart:'Replace this section’s sound and rhythm with the editor loop. Keep the section name and duration.',
 newSong:'Start an empty timeline with the current loop. Save a copy first to keep the old arrangement permanently.',
 projectName:'Give your project a name so you can find it among your local saves.',
 saveProject:'Make a named copy of the current loop and arrangement in this browser. Clearing site data removes local copies.',
 backupSong:'Download an editable .loop.json file containing your loop, song sections, samples and history. This is the portable backup.',
 importSong:'Open a Loop Studio .loop.json backup from a device. You can restore the previous draft afterward.',
 draftState:'The draft saves automatically in this browser. Use Save / Open → Save file for a separate backup.'
};
const knobs={
 Sub:'The frequency the kick settles on. Lower values give a deeper fundamental. Try 42–50 Hz for a solid low end.',
 Sweep:'How far above the sub frequency the kick starts. More sweep gives a sharper pitch attack.',
 Fall:'How quickly the pitch falls to the sub note. Short values snap, longer ones bend.',
 Tail:'How long the kick rings. Shorten it if it runs into the next kick or masks the bass.',
 Punch:'Adds a short bright click at the start to help the kick cut through.',
 Drive:'Saturate the kick to add harmonics and density. Increase gradually.',
 Depth:'Blend in the low rumble underneath the dry kick.',
 Decay:'Set how long the rumble echoes. High values carry it across several beats.',
 Cutoff:'Highest frequencies allowed through the rumble filter. Lower for a darker tail.',
 Filter:'Open or close the performance filter. This is the horizontal axis of the XY pad.',
 Reverb:'Send more signal into the room effect. This is the vertical axis of the XY pad.'
};
const groups={
 bars:['Loop and edit the first bar.','Loop and edit the second bar.','Alternate A and B. The editor follows the playing bar.'],
 brush:['Paint soft hits for background texture.','Paint regular hits. Tap the same level again to remove it.','Paint strong hits to emphasize part of the groove.','Remove hits wherever you tap or drag.'],
 effects:['Cut low frequencies for a breakdown. Turn it off to bring the bass back.','Add a dotted-eighth echo with feedback. Try a short burst before a drop.','Blend in saturated audio for extra grit and harmonics.','Chop the output into sharp sixteenth-note pulses.']
};
// Sound descriptions follow the ten choices in each instrument family.
const palette=[
 ['A round 49 Hz kick with a soft click. Leave a little space before the bass enters.',
 'Short 55 Hz kick with a fast, bright attack. Try it in a busy groove.',
 'A pitched triangle adds bite above the 49 Hz body.',
 'A second low tone follows the hit by a sixteenth note. Try it with the separate Rumble effect off first.',
 'A deep 36.7 Hz body with a quick fall. Give the tail space between hits.',
 'Long 41 Hz decay and a soft attack. Use fewer bass notes so it can ring.',
 'Short, saturated kick with a steep pitch drop. Works well with fast doubles.',
 'A delayed low resonance creates a hollow thud. Keep extra reverb low.',
 'The deepest kick in this bank, around 33 Hz. A higher layer helps it carry on smaller speakers.',
 'Fast pitch sweep, sharp noise and a bright attack for dense percussion.'],
 ['Rounded hand drum. Alternate accents and ghost hits for a rolling pattern.',
 'Low, smooth drum with a falling pitch. Try a short fill at the end of bar B.',
 'Higher, shorter hand drum. Use it to answer the kick on offbeats.',
 'A sharp hand slap with extra low body. Try alternating strong and soft strokes.',
 'Hollow low knock that doubles as a bass note. Leave space around the kick.',
 'Ringing pitched drum with strong upper tones. Draw a short melody in Notes.',
 'A low air-like thump with a hollow, resonant strike.',
 'Deep, weighty drum. Try sparse hits between the main kicks.',
 'The pitch bends upward after the hit. Use it for call and response.',
 'A bright metal shell and short pitched ring. Good for a syncopated fill.'],
 ['Three staggered noise bursts give this clap its spread.',
 'A pitched drum body under a longer burst of noise. Try beats two and four.',
 'A dry, high click with little tail. Use it for quieter ghost notes.',
 'Very short double attack. Leave space between snaps for a crisp backbeat.',
 'A strong body with a splash of noise. Try rapid soft notes around accents.',
 'Bright, quick rim strike for broken rhythms.',
 'A noisy hand strike with a second short burst for texture.',
 'A ringing, pitch-bent snare with a longer tail. Try it with Dub echo.',
 'Fast downward sweep with a very short noise burst.',
 'A resonant metal strike above a noisy snare body.'],
 ['Short metallic tick. Try steady eighth notes with alternating accents.',
 'Longer metallic wash. Place it between kicks to lift the groove.',
 'Soft, slightly delayed attack for a looser pulse.',
 'Long bright wash with four ringing partials. Use sparingly over busy hats.',
 'A short cluster of grainy hits. Try offbeat accents.',
 'A longer cascade of tiny strikes. Leave room for it to unfold.',
 'A dense, short rattle that fills gaps between hats.',
 'Evenly spaced, high chirps create a rhythm inside one hit.',
 'A bright metal tick with a short, pitched ring.',
 'A scattering of lower, woody rattles with tiny pitched accents.'],
 ['A short wooden knock with a quick pitch drop.',
 'A bright bell with a gently beating tail. Try single offbeat notes.',
 'A very short, high click that outlines syncopation.',
 'Two alternating bell pitches when no melody is drawn.',
 'A metallic double tone with a short decay. Try a repeating three-hit figure.',
 'A long 440 Hz ring with widely spaced overtones.',
 'Two close tones beat against each other for a shimmering bronze sound.',
 'Bright, clear 880 Hz chime. Lower the tuning for a softer register.',
 'Low bell with the longest decay in this family. Let each strike ring.',
 'A plucked, pitched attack with a short woody shimmer.'],
 ['A deep sine with quieter upper harmonics. Leave space for the kick.',
 'A resonant sawtooth with a moving filter. Try a short repeating riff.',
 'Four sawtooth notes form a filtered chord. Add a little delay.',
 'Two slightly detuned saws create a rolling bass texture.',
 'An inharmonic descending call over a lower tone. Try single accents.',
 'An upward chirp with a low punch underneath.',
 'Three short, falling pings from a single trigger.',
 'A low, strongly modulated bass with a rough attack.',
 'Three nearby pitches create a buzzing, shifting drone.',
 'A stack of five staggered, rising chirps. One trigger makes a fill.']
];
function describe(el){
 if(el.dataset.explain)return el.dataset.explain;
 const owner=el.parentElement.id,idx=[...el.parentElement.querySelectorAll(':scope > button')].indexOf(el);
 if(el.dataset.tool==='perform')return topics.xy;
 const key=el.dataset.space||el.dataset.tool||el.id;
 if(el.dataset.parameter){
  if(el.closest('#tensionPanel')){
   const rope={pressure:'Set the target load. The white mark shows the target and the amber ticks show actual pressure.',friction:'Brighten the friction in the recorded pull. The meter flashes on impacts.',body:'Bring out the deep resonance of the rope bundle.',fibers:'Bring the scratchy close-up sounds forward.',speed:'Change the speed and pitch of the pull.',strain:'Increase how far the creak rises in pitch under load.',recoil:'Set how quickly the rope returns to slack in silence.'};
   if(rope[el.dataset.parameter])return rope[el.dataset.parameter]
  }
  const help={

   torque:'Increase the rotor rate and FM depth.',heat:'Open the exhaust filter.',grit:'Push the rotor through saturation.',impact:'Lengthen the industrial hits.',pulse:'Increase amplitude modulation.',steel:'Spread the FM ratios apart.',
   rings:'Move from harmonic overtones to glassy partials.',collision:'Increase the density of bell strikes.',mallet:'Sharpen the attack of the struck partials.',shimmer:'Bring out the upper partials.',decay:'Set how long each note rings out.',
   cutoff:'Open the acid filter.',resonance:'Emphasize the cutoff frequency.',slide:'Glide between pitches.',accent:'Emphasize syncopated steps.',squash:'Push the phrase into saturation.',
   shade:'Shape the brightness of chord stabs.',feedback:'Feed more echoes back into the delay.',stabs:'Change chord density.',spread:'Widen the chord voicing.',tape:'Add pitch movement to echoes.',
   vowel:'Move between vocal formants.',harmony:'Blend the upper voices into the choir.',vibrato:'Increase the depth of pitch modulation.',bloom:'Shape the choral swell.',
   flock:'Increase the density of calls.',altitude:'Shift the calls higher.',bend:'Bend each call through a wider pitch interval.',scatter:'Spread the calls apart.',trill:'Add rapid pitch modulation.',length:'Stretch each call.',
   pressure:'Drive the pipes into saturation and open the filter.',depth:'Shift the balance toward low pipe harmonics.',mass:'Slow the response of the pipes to movement.',chamber:'Send the pipes into a long stone chamber.',fracture:'Detune the partials for a rough, unstable ensemble.',breath:'Add a stream of filtered air through the pipes.',
   position:'Scan from the beginning of the source to the end.',density:'Set how many grains start per second.',size:'Stretch the duration of individual grains.',spray:'Scatter the grains around your scan position.',jitter:'Vary grain timing and pitch.',pitch:'Tune the grains from one octave down to one up. 50% is the original pitch.',
   metal:'Increase metallic overtones.',light:'Open the low-pass filter to brighten the sound.',speed:'Change orbit speed and the rate of internal movement.',swell:'Control how slowly the layer fades in.',level:'Balance this instrument against the rest of the studio.',width:'Spread the sound across the stereo field.',space:'Send the sound into stereo reverb.'
  };
  if(help[el.dataset.parameter])return help[el.dataset.parameter]
 }
 if(key==='tensionOrb')return 'Drag right to raise target pressure and up to increase friction with the default axes. The rope straightens as pressure builds.';
 if(key==="tensionRoot")return "Transpose the rope recordings. Lower notes give a slower, heavier pull.";
 if(key==="tensionChord")return "Choose one isolated rope recording. Every pull follows the same take.";
 if(topics[key])return topics[key];
 if(Object.hasOwn(foundry,key))return foundry[key].hint;
 if(Object.hasOwn(tools30,key))return tools30[key].tip;
 if(key==='layers')return 'Blend the ten instruments, switch layers on, or solo an engine.';
 if(key==='master')return 'Polish the whole mix with three bands of EQ and adjustable compression.';
 const part=key.match(/^(exo|abyss|rift|reactor|prism|acid|relay|choir|swarm|tension|fracture|parasite|faultline)(.+)$/);
 if(part){
  const suffix=part[2];
  if(['X','Y'].includes(suffix))return 'Assign a parameter to the '+suffix+' axis. Choosing the other axis’s parameter swaps them. The previous parameter returns as a slider.';
  if(suffix==='Root')return 'Tune the lowest voice of the instrument.';
  if(suffix==='Orb')return topics.exoOrb;
  if(suffix==='Generate')return 'Create and audition a new patch. Keeps Level and axis assignments. Undo restores the previous patch.';
  if(topics['exo'+suffix])return topics['exo'+suffix]
 }
 if(groups[owner])return groups[owner][idx];
 if(owner==='complexity')return idx?topics.advanced:topics.simple;
 if(el.closest('.track'))return el.matches('select')?'Pick a sound for this row. Its rhythm stays in place.':'Mute or unmute this track. A solo in Mix can also silence other tracks.';
 if(el.closest('#grid'))return 'A step is one sixteenth of a bar. Tap to toggle a hit or drag across squares. Brighter orange means a stronger hit.';
 if(el.closest('#noteRoll'))return 'Set the pitch for this step. Higher rows play higher notes. Tap a note again to erase it.';
 if(el.closest('#halves'))return 'Show this half of the 16-step bar on a narrow screen. Playback still uses all 16 steps.';
 if(el.closest('#locks'))return 'Protect this track’s sound and rhythm from Generate, Mutate and Evolve.';
 if(el.closest('#voices'))return (palette[$('instrument').selectedIndex][idx]||el.textContent+' · Night shift voice.')+' Select it with playback stopped to preview.';
 if(el.closest('#scenePads'))return 'An empty slot saves your loop. Tap a saved slot to recall it on the next bar, or tap again to cancel the queue.';
 if(el.closest('#oneshots'))return ['A tempo-linked hand drum fill.','A short chord that works well with Dub echo.','A sharp electronic accent.','A tempo-linked sweep for transitions.','A rolling tuned drum fill.','A detuned stereo bell.','A diving call with dotted repeats.','A suspended stereo chord.'][idx]+' Triggers on the next step during playback. Tune it in Sound → Instruments.';
 if(el.closest('#repeatKeys'))return 'Hold to repeat this fraction of a bar. Release to return to the groove. Shorter fractions make faster rolls.';
 if(el.closest('#songStrip'))return 'Select this section to change its tracks and length. Drag it or use the arrow buttons to reorder.';
 if(el.closest('#partTracks'))return 'Lit tracks play in this section. Toggle a track here without changing the source loop.';
 if(el.closest('#projectRows'))return el.textContent.includes('Delete')||el.textContent.includes('delete')?'Remove this saved copy from the browser after confirmation. Export a backup first.':el.textContent.includes('Restore')?'Return to the draft you had before opening or starting a project.':'Load this saved copy into the editor and timeline.';
 if(el.closest('.strip')){
  if(el.matches('button'))return 'Isolate this channel. Solo multiple tracks to hear them together.';
  return ['Set this instrument’s volume before the master output.','Place the track between the left and right speakers. C is center.','Send some of this track to the delay. The master Delay control sets the return level.'][[...el.closest('.strip').querySelectorAll('input')].indexOf(el)]
 }
 if(el.closest('#pitchStrip'))return 'Tune this sample independently in semitones. Raising its pitch also shortens playback.';
 if(el.closest('#tuning,#noteRoot'))return 'Tune the current track in semitones. The global pitch and drawn notes are added to this setting.';
 return knobs[el.getAttribute('aria-label')]||'Inspect the current studio setting. Close Help to edit it.'
}
const selector='button,select,input,a,canvas,#xy,#autoGraph,#monitor,#takeInfo,#songTime,#draftState,#position,#soundNote,#editBar,#fromDNA';
const names={abyssOrb:'Abyss',riftOrb:'Rift',exoOrb:'Exosphere',scope:'Stereo waveform',monitor:'Peak output',autoGraph:'Automation graph',kickTrace:'Kick shape',xy:'Filter and reverb',songTime:'Song duration',takeInfo:'Recording',draftState:'Autosave',position:'Playhead',soundNote:'Selected voice',editBar:'Pattern',fromDNA:'Source groove'};
let active=false,selected,savedTitle='';
function target(e){
 const el=e.target.closest(selector)||e.target.closest('label')?.querySelector('input');
 return el&&deck.contains(el)&&!card.contains(el)&&el!==toggle?el:null
}
function clear(){
 if(!selected)return;
 selected.classList.remove('inspected');
 if(savedTitle&&!selected.title)selected.title=savedTitle;
 selected=null
}
function describeTarget(el){
 if(!el)return;
 if(el!==selected){
  clear();selected=el;savedTitle=el.title;
  if(savedTitle)el.removeAttribute('title');
  el.classList.add('inspected')
 }
 const label=names[el.id]||el.getAttribute('aria-label')||el.innerText.trim();
 $('guideTitle').textContent=label;
 $('guideText').textContent=describe(el);
 const r=el.getBoundingClientRect();
 card.classList.toggle('above',r.top>innerHeight*.53)
}
function enable(value){
 active=value;clear();card.hidden=!value;toggle.ariaPressed=String(value);
 deck.classList.toggle('guiding',value);card.classList.remove('above');
 if(value){
  $('guideTitle').textContent='Explore Loop Studio';
  $('guideText').textContent='Hover, tap or tab to a glowing control to learn what it does. Browse tabs freely. Close Help or press Esc to edit.'
 }
}
toggle.onclick=()=>enable(!active);
$('guideClose').onclick=()=>{enable(false);toggle.focus({preventScroll:true})};
const navigation=el=>el.matches('[data-space],[data-tool],#complexity button')&&!deck.matches('.blending,.songRunning')&&!$('cycle').disabled;
for(const type of ['pointerover','focusin'])deck.addEventListener(type,e=>{
 if(!active)return;
 if(type==='pointerover'&&e.pointerType==='touch')return;
 describeTarget(target(e))
},true);
for(const type of ['pointerdown','mousedown','click','dragstart','beforeinput','contextmenu']){
 deck.addEventListener(type,e=>{
  if(!active)return;
  const el=target(e);if(!el)return;
  describeTarget(el);
  if(navigation(el))return;
  e.preventDefault();e.stopImmediatePropagation()
 },true)
}
window.addEventListener('keydown',e=>{
 if(!active)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();enable(false);return}
 if(!deck.contains(e.target)||e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab')return;
 const el=target(e);
 if(['Enter',' '].includes(e.key)&&(!el||navigation(el)))return;
 if(el)describeTarget(el);
 e.preventDefault();e.stopImmediatePropagation()
},true);
document.addEventListener('pointerdown',e=>{if(active&&!deck.contains(e.target))enable(false)},true);
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&active)enable(false)}).observe(deck);
})();
