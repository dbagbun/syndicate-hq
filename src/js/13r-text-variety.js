// ═══════════════════════════════════════════════
// MORE WORDS — extra commentary, round-aware lines, world news, crowd
// reactions, walk-out music and media shows, so long careers repeat less.
// (Adds to the pools defined in 12, 11, 05, 09, 07 and 03.)
// ═══════════════════════════════════════════════
const surn=f=>f.name.split(' ').pop();
COMMENTARY.OPENING.push(
  (a,b)=>`Round one. ${a.name} takes the centre of the ring straight away.`,
  (a,b)=>`Feints, a few jabs, nothing landing yet. They're reading each other.`,
  (a,b)=>`${b.name} starts behind a tight guard, ${a.name} probes with the lead hand.`,
  (a,b)=>`Fast start from ${a.name} — no feeling-out process tonight!`,
  (a,b)=>`A respectful touch of gloves and then ${surn(a)} goes straight to work.`);
COMMENTARY.DOMINANT_A.push(
  (a,b)=>`One-way traffic. ${a.name} is winning every exchange.`,
  (a,b)=>`${b.name} looks lost out there — ${a.name} is a step ahead of everything.`,
  (a,b)=>`${surn(a)} is putting on a clinic. The judges won't struggle with this round.`,
  (a,b)=>`Everything ${a.name} throws is landing. ${b.name}'s corner will have plenty to say.`,
  (a,b)=>`${a.name} is beating ${b.name} to the punch again and again.`);
COMMENTARY.DOMINANT_B.push(
  (a,b)=>`What a turnaround — ${b.name} is the one dictating now.`,
  (a,b)=>`${a.name} has gone quiet. ${b.name} is taking the fight to him.`,
  (a,b)=>`The momentum is all with ${b.name}. ${surn(a)} needs to find something.`,
  (a,b)=>`${b.name} is landing the bigger shots and ${a.name} is starting to look worried.`);
COMMENTARY.HURT_A.push(
  (a,b)=>`${a.name} is wobbling! He's holding on to anything he can find!`,
  (a,b)=>`Big trouble for ${a.name} — his legs are doing a dance of their own.`,
  (a,b)=>`${a.name} is out on his feet but somehow still upright!`,
  (a,b)=>`${surn(a)} spits out his gumshield to buy a few seconds. The referee isn't fooled.`);
COMMENTARY.HURT_B.push(
  (a,b)=>`${b.name} is hanging on! ${a.name} is throwing everything!`,
  (a,b)=>`${a.name} has ${b.name} in all sorts of trouble here!`,
  (a,b)=>`${b.name} is defending with his face — the referee is hovering!`,
  (a,b)=>`${surn(b)} stumbles into the ropes and ${a.name} is all over him!`);
COMMENTARY.CLINCH.push(
  (a,b)=>`Heads together, nobody can get a punch off. The referee pulls them apart.`,
  (a,b)=>`${a.name} leans on ${b.name} and the referee calls break.`,
  (a,b)=>`Plenty of holding in there — the crowd want more action.`,
  (a,b)=>`${b.name} ties up the arms and walks ${a.name} back to the ropes.`);
COMMENTARY.BODY.push(
  (a,b)=>`${a.name} digs a right hand under the elbow. That's a punch that takes your breath away.`,
  (a,b)=>`Thudding hooks to the body from ${a.name}. ${b.name}'s elbows are dropping.`,
  (a,b)=>`${a.name} goes to the liver — ${b.name} doesn't want any more of those.`,
  (a,b)=>`Investment downstairs from ${a.name}. The interest gets paid later.`);
COMMENTARY.CLEAN.push(
  (a,b)=>`Stiff jab from ${a.name} snaps ${b.name}'s head back.`,
  (a,b)=>`Short right hand inside from ${a.name}. Perfectly placed.`,
  (a,b)=>`${a.name} doubles the jab and lands the right behind it. Lovely.`,
  (a,b)=>`Check hook from ${a.name} as ${b.name} comes in — great shot!`,
  (a,b)=>`${a.name} lands a sharp uppercut through the guard.`);
COMMENTARY.MISS.push(
  (a,b)=>`${a.name} lunges with the left hook and finds nothing but air.`,
  (a,b)=>`${b.name} pulls back from the right hand — never a threat.`,
  (a,b)=>`${a.name} misses with a combination and ${b.name} smiles at him.`,
  (a,b)=>`Good head movement from ${b.name} — three punches, three misses.`);
COMMENTARY.LATE_ROUND.push(
  (a,b)=>`The ten-second clapper goes and ${a.name} lets his hands fly!`,
  (a,b)=>`${a.name} finishes the round strong — that could steal it.`,
  (a,b)=>`A big flurry at the bell from ${b.name}. Clever boxing.`,
  (a,b)=>`Bell. ${a.name} walks back to his corner shaking his head.`);
COMMENTARY.SWARMER_ATK.push(
  (a,b)=>`${a.name} never takes a backward step — hooks, uppercuts, more hooks.`,
  (a,b)=>`${a.name} cuts the ring off beautifully. ${b.name} has nowhere to go.`,
  (a,b)=>`Head on the chest, ${a.name} grinds away on the inside.`);
COMMENTARY.SLUGGER_ATK.push(
  (a,b)=>`${a.name} swings for the fences — a left hook that whistles past ${b.name}'s chin.`,
  (a,b)=>`${a.name} plants his feet and lets the right hand go. The crowd gasps.`,
  (a,b)=>`Every punch ${a.name} throws is meant to end it.`);
COMMENTARY.OUTBOXER_ATK.push(
  (a,b)=>`${a.name} pivots off the ropes and ${b.name} is punching at shadows.`,
  (a,b)=>`Feet, jab, gone. ${a.name} is making this look easy.`,
  (a,b)=>`${a.name} controls the distance with the jab. ${b.name} can't get close.`);
COMMENTARY.COUNTER_ATK.push(
  (a,b)=>`${b.name} throws the jab and eats a right hand over the top from ${a.name}.`,
  (a,b)=>`Pull-counter from ${a.name}! ${b.name} walked straight onto it.`,
  (a,b)=>`${a.name} is waiting, waiting… and times ${b.name} perfectly.`);
COMMENTARY.BOXER_P_ATK.push(
  (a,b)=>`${a.name} boxes for a minute, then plants and throws a four-punch combination.`,
  (a,b)=>`${a.name} switches the attack to the body, then back upstairs. Smart fighting.`,
  (a,b)=>`${a.name} steps in behind the jab and lands the hook on the way out.`);
// round-aware lines, picked now and then by getRichCommentary
COMMENTARY.EARLY=[
  (a,b,r)=>`Still early — round ${r}. ${a.name} is banking the rounds with the jab.`,
  (a,b,r)=>`${a.name} and ${b.name} are still working each other out in round ${r}.`,
  (a,b,r)=>`Patient start from ${a.name}. There's a long way to go.`,
  (a,b,r)=>`${b.name} is looking for the counter, ${a.name} isn't giving him one yet.`];
COMMENTARY.MIDDLE=[
  (a,b,r)=>`Round ${r} — the fight is settling into a pattern, and ${a.name} likes the pattern.`,
  (a,b,r)=>`Halfway point approaching. ${a.name} looks the fresher man.`,
  (a,b,r)=>`${b.name}'s corner were shouting for the jab. He hasn't listened.`,
  (a,b,r)=>`Both men are sweating now. ${a.name} is the busier.`];
COMMENTARY.CHAMP_ROUNDS=[
  (a,b,r)=>`The championship rounds. This is where you find out who wants it more — and ${a.name} wants it.`,
  (a,b,r)=>`Round ${r}. Both men are tired, but ${a.name} is digging deep.`,
  (a,b,r)=>`${b.name}'s legs look heavy now. ${a.name} senses it.`,
  (a,b,r)=>`Late in the fight and ${a.name} is still throwing with bad intentions.`,
  (a,b,r)=>`Every round counts now. ${a.name} knows the scorecards could be close.`];

// world news
BOXING_NEWS.push(
  (f,d)=>`${f.name} moves camp to altitude for the next fight — "I want to be the fittest man in the ${DIVS[d].name} division."`,
  (f,d)=>`${f.name} and his promoter at odds over the next opponent. "We'll sort it out," says the camp.`,
  (f,d)=>`${f.name} wins a landslide fan vote as the most exciting fighter in ${DIVS[d].name}.`,
  (f,d)=>`Sparring footage of ${f.name} leaks online — and the comments are brutal.`,
  (f,d)=>`${f.name} opens a youth boxing club in ${f.nat.name}. "Somebody did it for me."`,
  (f,d)=>`Doctors clear ${f.name} after a scare in camp. The fight goes ahead.`,
  (f,d)=>`${f.name}'s trainer: "He's the best he's ever been. Mark my words."`,
  (f,d)=>`Ticket rush for ${f.name}'s next fight crashes the venue's website.`,
  (f,d)=>`${f.name} calls the ${DIVS[d].name} rankings "a joke" after another week at #${f.rank}.`,
  (f,d)=>`Sources say ${f.name} turned down a seven-figure offer to move up in weight.`,
  (f,d)=>`${f.name} hires a new strength and conditioning coach. "Same power, more gas."`,
  (f,d)=>`${f.name} on a podcast: "People forget I was a ${f.age<25?'kid':'nobody'} not long ago."`,
  (f,d)=>`Odds tighten for ${f.name}'s next fight after reports of a sparring knockdown.`,
  (f,d)=>`${f.name} signs a boot and apparel sponsorship — the biggest in the ${DIVS[d].name} division.`,
  (f,d)=>`Promoters circle as ${f.name}'s contract enters its final year.`);
CROWD_HOME.push(
  (a,c)=>`${c} is on its feet — ${a} is giving them exactly what they came for.`,
  (a,c)=>`Every jab ${a} lands gets a cheer in ${c}.`,
  (a,c)=>`The noise in ${c} goes up a level. ${a} looks ten feet tall.`);
CROWD_AWAY.push(
  (a,c)=>`${a} gets nothing from the ${c} crowd but he's winning the exchanges.`,
  (a,c)=>`A chorus of boos for ${a} — he blows a kiss to the crowd. ${c} hates it.`,
  (a,c)=>`${c} is getting nervous. ${a} isn't supposed to be doing this well.`);
WALK_MUSIC.push('a brass band from his hometown','a 90s club classic','an orchestral movie theme','a boxing-film anthem everyone knows','a children\'s choir singing his name','a slowed-down ballad that builds into a drop');
MEDIA_SHOWS.push('the morning sports show','Between the Ropes radio','a viral YouTube channel','the Saturday boxing roundtable');
PULLOUT.push('tore a muscle in his shoulder','has a back injury from his final sparring session','came down with flu in fight week');
