#!/usr/bin/env python3
"""Source of the narration of episode 1 (the 9-minute cut of script_v2.md). Writes script.json next to it and, with a
path as the argument, the readable script (Markdown) for the author.   python3 episodes/ep01/make_script.py [out.md]
A line: text, or (text, gap after it in seconds). Blocks are one TTS request each."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
S = [  # (block, chapter, mood of the read, lines)
 ('A', '0 · Cold open', 'hook: fast, low, certain', [
  ('One save slot.', 0.35),
  'Say "save," and this second is yours. Say "load," and you\'re back in it.',
  'Level one: you ace a test you never studied for.',
  'Level two: you dodge fourteen dodgeballs without blinking.',
  'Level four: a blindfolded half-court shot in front of the whole school.',
  ('And level nine?', 0.45),
  'At level nine, you\'d trade them all for three more seconds.',
  ('Because you\'re about to save at the worst second of your life.', 0.7)]),
 ('B', '0 · Cold open', 'title beat, flat', [('It starts on a Monday.', 0.6)]),
 ('C', 'I · Level Zero', 'light, dry humour', [
  'Your name is Theo. You\'re sixteen. Your stats are not impressive.',
  'You live above your grandma June\'s laundromat.',
  'Dryer number seven has been broken for twenty years. Last night, it dinged.',
  ('One laundry ticket. Still warm.', 0.45)]),
 ('D', 'I · Level Zero', 'reading the ticket aloud, deadpan', [
  '"One save slot. Say \'save\' to save. Say \'load\' to return."',
  ('"A new save erases the old one. No refunds."', 0.5)]),
 ('E', 'I · Level Zero', 'cafeteria: wry, building to the yell, then deadpan', [
  'You bring it to school. Obviously.',
  'This is Dev. Your one friend. Since second grade.',
  '"Bro. That\'s a laundry ticket."',
  'He\'s right. So you test it right there. In a cafeteria holding three hundred people.',
  ('"Save."', 0.6),
  'Then you do the thing from your nightmares.',
  ('You climb on the table and yell, "I LOVE CAFETERIA PIZZA!"', 0.55),
  ('Silence. Then one voice.', 0.4),
  ('"Sit down, laundry boy."', 0.45),
  'Three hundred people laugh at once. Your soul leaves your body.',
  ('"Load."', 0.6),
  'You\'re in your seat. Tray full. Nobody\'s looking.',
  'Three hundred people. Zero memories. Just you.',
  ('You do it nine more times. For science.', 0.7)]),
 ('F', 'II · Level 1: Cheater', 'conspiratorial, quick', [
  'Gamers have a name for this. Save scumming.',
  'Save before every risk. Reload until you win.',
  'In a game, it\'s cheating. In high school, it\'s a superpower.',
  'Fifth period. Pop quiz. You save at the door.',
  'First try: forty percent.',
  ('But she reads the answers out loud. You listen. Then: load.', 0.45),
  'Second try: one hundred.',
  'The ticket prints a new line by itself. Level one: Cheater.',
  ('Eight to go. How far would you take it?', 0.7)]),
 ('G', 'III · Level 2: Untouchable', 'sports-commentary energy', [
  'Tuesday. Gym. Dodgeball.',
  'You\'ve met Brick. Varsity left guard. He throws like the ball owes him money.',
  'His throw crosses the gym in half a second. Your eyes need half of that just to notice.',
  ('Unless you\'ve already seen it.', 0.4),
  'Load. Lean left.',
  'Load. Duck.',
  'Load. Don\'t even look.',
  'From Brick\'s side, you just dodged fourteen in a row with your hands in your pockets.',
  'The whole gym is laughing. Not at you.',
  ('Level two: Untouchable.', 0.5),
  'Remember the fourteen dodgeballs.',
  ('Because you do the one thing you can\'t take back. You save.', 0.7)]),
 ('H', 'IV · Level 3: Smooth', 'softer, amused', [
  'And then there\'s Mia.',
  'You\'ve wanted to talk to her for two years. Now you can\'t fail.',
  'Attempt one: you call her "Maya."',
  'Attempt nine: she laughs. You keep attempt nine.',
  'By Wednesday, she thinks nobody has ever gotten her like this.',
  ('She\'s met you thirty-one times. Level three: Smooth.', 0.7)]),
 ('I', 'V · Level 4: Legend', 'big, building to the shot', [
  'Thursday. Pep rally. Four hundred people in one gym.',
  'The football team opens it the way they open every play.',
  ('"Blue eighty! Set! Hut!"', 0.5),
  'Then the principal holds up a basketball.',
  '"Anyone who makes it from half court, blindfolded, cancels homework for the entire school."',
  'Nobody ever makes it. Call it one in a thousand.',
  'Fine. You have a thousand tries.',
  ('"Save."', 0.5),
  'Miss. Load. Miss. Load.',
  'Here\'s the catch. Your body resets with every load. Only your memory comes with you.',
  'So you don\'t get stronger. You get exact.',
  ('Attempt two hundred and six.', 0.55),
  ('Nothing but net.', 0.45),
  ('The gym detonates.', 0.6),
  ('Four hundred people saw one shot. You took two hundred and six. Level four: Legend.', 0.7)]),
 ('J', 'VI · Level 5: Psychic', 'the fun drains out', [
  'By now you\'ve lived this week more than once.',
  'You know who trips on the stairs. Which locker jams. What\'s for lunch.',
  ('Level five: Psychic. It\'s the first level that isn\'t fun.', 0.5),
  'And remember the fine print. A new save erases the old one.',
  'Tuesday\'s dodgeballs are permanent. Brick\'s face is permanent.',
  'And Dev invites you to wing night. You\'re busy perfecting Thursday.',
  ('He stops asking on Friday.', 0.5),
  ('Five levels in four days. Four left.', 0.6)]),
 ('K', 'Subscribe', 'aside to the viewer, quick', [
  'Quick thing. You can\'t reload this video. You can subscribe.',
  ('One click. Saves automatically.', 0.6)]),
 ('L', 'VII · Friday, 4:07 PM', 'quiet, then dread', [
  'Friday. The first rain all week.',
  'Mia is waiting under the laundromat awning.',
  'You\'re holding a bag of clean towels and a question about the spring dance.',
  'So you do what you always do before something scary.',
  ('"Save."', 0.55),
  ('"Save what?" says Mia.', 0.4),
  'And behind you, a horn.',
  'Across the street. The crosswalk. Dev.',
  'He\'s carrying two burritos. One is for you.',
  ('He was coming to make up.', 0.45),
  ('The van doesn\'t stop.', 1.0)]),
 ('M', 'VIII · Three Seconds', 'tense, clipped', [
  ('You don\'t remember deciding to say it.', 0.5),
  '"Save what?" says Mia.',
  'You\'re back. Under the awning. And you understand what you\'ve done.',
  ('You saved three seconds before the worst moment of your life.', 0.45),
  'You run. Dev is twenty-five meters away.',
  'Usain Bolt, in the fastest race ever run, needed two point nine seconds for his first twenty.',
  ('You\'re in wet sneakers, and you start by turning around.', 0.6),
  ('Load. You run faster. You\'re nine meters short.', 0.5),
  'Load. You don\'t run. You yell his name.',
  ('Dev hears you. Dev stops. Dev turns around to wave. In the middle of the lane.', 0.6),
  ('You never yell his name again.', 0.6)]),
 ('N', 'IX · Witness', 'worn down, then noticing', [
  'Your legs reset every time. So you train the only thing you keep: the start.',
  'By load fifty, your first step is flawless. Level six: Perfect Start.',
  ('You\'re still six meters short.', 0.6),
  '"Save what?" You used to love that smile.',
  ('Now it\'s the sound a door makes when it locks.', 0.6),
  'Load two hundred. You stop running. You start looking.',
  'The driver isn\'t a monster. His light is green. His foot is already on the brake.',
  'And at the bus stop, two steps from Dev: Brick.',
  'He sees the van first. And he freezes. It isn\'t cowardice. It\'s wiring.',
  ('Level seven: Witness. You know everything about these three seconds. Except how to stop them.', 0.7)]),
 ('O', 'X · Fourteen Dodgeballs', 'desperate', [
  'Load. You point and scream: "BRICK! GRAB HIM!"',
  'Brick hears you. Brick looks at you. And Brick remembers fourteen dodgeballs.',
  ('He doesn\'t move.', 0.6),
  'You saved over Tuesday. You can\'t go back and be decent.',
  'You try "please." You try his full name. Words take too long.',
  ('You need something that moves Brick before Brick decides.', 0.7)]),
 ('P', 'XI · Blue Eighty', 'the idea arrives', [
  ('And then you remember Thursday. The pep rally.', 0.4),
  ('"Blue eighty! Set! Hut!"', 0.45),
  'Linemen don\'t watch the ball. They listen for the count.',
  'A trained ear reacts in about fifteen hundredths of a second. Faster than the eye. Faster than thought.',
  'Brick has heard that count ten thousand times.',
  ('Level eight: Listener. The first level you didn\'t earn alone.', 0.8)]),
 ('Q', 'XII · Load 612', 'the climax: held breath, then release', [
  '"Save what?" says Mia.',
  'Three seconds. You don\'t run.',
  ('You turn to the one person who hates you most.', 0.4),
  ('"BLUE EIGHTY! SET! HUT!"', 0.5),
  'Brick\'s face doesn\'t change. His legs do.',
  ('Two steps.', 0.4),
  ('He hits Dev like a blocking sled.', 0.45),
  ('The van takes the burritos. And nothing else.', 0.8),
  ('Three point two seconds. You\'ve never been here before.', 0.8)]),
 ('R', 'XIII · Not Perfect', 'relief, then temptation, then June', [
  'Dev is on the sidewalk, yelling. Yelling is good.',
  '"My WRIST! Also my BURRITOS!"',
  'Broken wrist. Six weeks in a cast. Brick\'s shoulder is dislocated. He\'ll miss the playoffs.',
  'You can feel the word in your mouth. One more load. A cleaner run.',
  ('You\'ve done six hundred. What\'s one more?', 0.6),
  'Then a hand lands on your shoulder. June.',
  ('"Clean enough," she says.', 0.45),
  '"You wash a shirt forever, there\'s no shirt left."',
  ('She has no idea what she\'s talking about. She\'s exactly right.', 0.8)]),
 ('S', 'XIV · Save', 'warm, slow', [
  'An hour later. The curb outside the laundromat.',
  'Dev, with a cast made of a magazine and tape. Brick, with his arm in a laundromat towel.',
  'One large fries, split four ways.',
  ('Nothing about this moment is perfect.', 0.5),
  'You take out the ticket. Friday, four oh seven and thirty-one seconds. The worst second of your life.',
  ('As long as it\'s in that slot, you can always go back to it.', 0.6),
  ('"Save."', 0.8),
  'The old one is gone.',
  ('And the ticket prints its last line. Level nine: Done Reloading.', 0.5),
  ('It was never a skill. It was a decision.', 0.5),
  ('You can never fix that wrist. Or that shoulder. You can also never lose them again.', 0.8)]),
 ('T', 'XV · Save What', 'tender, then the tag', [
  '"You keep saying that," says Mia. "Save what?"',
  'Six hundred and twelve times, you didn\'t have an answer.',
  ('You look at the curb. The fries. The idiots.', 0.5),
  ('"This."', 0.9),
  'A perfect run isn\'t a life. It\'s a recording of one.',
  ('Life is the run you stop reloading.', 0.8),
  'So: one slot, and you can\'t overwrite it. What moment do you save?',
  ('Tell me in the comments.', 0.8),
  ('Oh. And dryer seven? It just dinged again.', 1.2)]),
]
words = lambda t: re.findall(r"[A-Za-z0-9]+(?:['’][A-Za-z]+)?", t)
VOICE = {'provider': 'ElevenLabs', 'name': 'Mike Mills - Engaging Social Media', 'voice_id': 'x2Mp3WLNhBEjiIBi4a4f', 'model_id': 'eleven_v4',
         'settings': {'stability': 0.5, 'similarity_boost': 0.8, 'style': 0.2, 'use_speaker_boost': True, 'speed': 1.08}, 'takes': {}}
lines, blocks, n = [], {}, 0
for b, ch, mood, ls in S:
    blocks[b] = mood
    for x in ls:
        text, gap = (x, 0.3) if isinstance(x, str) else x
        n += 1; w = words(text)
        # speech time fitted on the first minute of v1 (Mike Mills, speed 1.08; rms error 0.34 s)
        est = round(max(0.45, -0.21 + 0.0569 * sum(len(k) for k in w) + 0.576 * len(re.findall(r'[.!?:]', text))), 2)
        lines.append({'id': 'l%03d' % n, 'block': b, 'chapter': ch, 'text': text, 'est': est, 'gap': gap})
json.dump({'episode': 'ep01', 'part': 'whole episode, 9-minute cut of script_v2', 'voice': VOICE, 'blocks': blocks, 'lines': lines}, open(os.path.join(HERE, 'script.json'), 'w'), indent=1, ensure_ascii=False)
tot = sum(l['est'] + l['gap'] for l in lines); nw = sum(len(words(l['text'])) for l in lines)
print('%d lines, %d words, %d characters, about %.1f min' % (len(lines), nw, sum(len(l['text']) for l in lines), tot / 60))
if len(sys.argv) > 1:
    out, cur, t = [], None, 0.3
    for l in lines:
        if l['chapter'] != cur: cur = l['chapter']; out.append('\n### %d:%02d  %s\n' % (t // 60, t % 60, cur))
        out.append('%s  %s' % (l['id'][1:], l['text'])); t += l['est'] + l['gap']
    open(sys.argv[1], 'w').write('\n'.join(out) + '\n')
