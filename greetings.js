// The line at the top of Today: something cute or silly, and never anything to work out. A new one every
// day, the same all day and on both Macs. The big list is gone through in a shuffled order before
// anything comes back, which takes more than a year. Some days have their own: a few holidays, and now
// and then one for the weekday or the month.
// {n} is the first name of whoever is at this Mac. One line each, short enough for the small window.
(function () {
  const lines = t => t.trim().split('\n').map(x => x.trim()).filter(Boolean);
  const ANY = lines(`
    Hi {n}! You look nice today. We can’t see you, but we’re sure.
    {n}! Our favorite person with a login.
    Hello {n}. Your chair missed you.
    Hi {n}. A pigeon said you’d be here.
    Good news, {n}. You’re still very likable.
    {n}, you’re doing great. Even the socks match. Probably.
    Hi {n}. Let’s do some work and then deserve a cookie.
    Hello {n}. Snack first, then everything else.
    {n}, today’s plan: be charming, drink water, repeat.
    Hi {n}. If anyone asks, we’re very busy.
    Hey {n}. You’re the best part of this computer.
    {n}, somebody somewhere is thinking of you. It’s a dog.
    Hi {n}. We made the bed. Just kidding, we’re an app.
    Hello {n}. Your coffee believes in you.
    {n}, you have excellent hair energy today.
    Hey {n}. We’d bring you soup if we had hands.
    Hi {n}. Small reminder: you’re adorable and capable.
    {n} is here! Quick, everybody look busy.
    Hello {n}. We were just talking about you. All good things.
    Hi {n}. Today’s dress code is cozy.
    {n}, you deserve a tiny parade.
    Hey {n}. Please accept this imaginary croissant.
    Hi {n}. We’ve been good. Mostly.
    {n}! We saved you the good seat.
    Hello {n}. Somewhere a puppy is learning to sit.
    Hi {n}. You’re like a warm blanket, but with deadlines.
    {n}, you’re the cheese to our macaroni.
    Hey {n}. Let’s pretend we’re morning people.
    Hi {n}. One thing at a time. Then a snack.
    {n}, today is a good day for a little dance.
    Hello {n}. Nobody saw you trip yesterday. Promise.
    Hi {n}. We love what you’ve done with your face.
    {n}, this is your sign to order dessert.
    Hey {n}. Ready to be wonderful for a few hours?
    Hi {n}. The to-do list is scared of you.
    {n}, we rate you five stars. No notes.
    Hello {n}. Deep breath. Shoulders down. Snack in hand.
    Hi {n}. If today gets weird, blame the pigeons.
    {n}, you’re proof that good people exist.
    Hey {n}. You had us at “hello?”
    Hi {n}. A cat would definitely sit on you. High praise.
    {n}, your vibe is freshly baked bread.
    Hello {n}. We’d high five you, but, you know. Screen.
    Hi {n}. Let’s be productive in a cute way.
    {n}, today you’re allowed two naps.
    Hey {n}. Put on a good song. We’ll wait.
    Hi {n}. Your future self says thanks. And buy more milk.
    {n}, you’re the reason the group chat is fun.
    Hello {n}. Is it lunch yet? Asking for a friend.
    Hi {n}. You’re 100% that person.
    {n}, did you do something with your eyebrows? Lovely.
    Hey {n}. We believe in you more than in weather apps.
    Hi {n}. The plants look happy to see you.
    {n}, remember: ducks don’t worry about email.
    Hello {n}. May your headphones never tangle.
    Hi {n}. May every elevator be waiting for you.
    {n}, may your avocado be perfectly ripe today.
    Hey {n}. May your phone stay at 100%.
    Hi {n}. May the train come right when you do.
    {n}, may you find money in an old jacket.
    Hello {n}. May nobody say “quick question” today.
    Hi {n}. May your lunch be better than expected.
    {n}, may all your toast land butter side up.
    Hey {n}. May the wifi be strong and the tea be hot.
    Hi {n}. May someone let you pet their dog.
    {n}, you’re a snack. Also, have a snack.
    Hello {n}. We’re wearing our good pixels for you.
    Hi {n}. Nice of you to drop by. We live here.
    {n}, today’s forecast is 100% you.
    Hey {n}. You’re a limited edition.
    Hi {n}. Let’s get this bread. Then toast it.
    {n}, you’re one good stretch away from greatness.
    Hello {n}. Blink twice if you need a cookie.
    Hi {n}. We told the inbox to be nice to you.
    {n}, please enjoy this compliment: wow.
    Hey {n}. Look at you, showing up like a champion.
    Hi {n}. Being this delightful must be tiring. Sit down.
    {n}, the couch called. We took a message.
    Hello {n}. Today we’re choosing joy. And carbs.
    Hi {n}. Somebody’s grandma would love you.
    {n}, you’re the human version of a long weekend.
    Hey {n}. You make “just one more thing” look easy.
    Hi {n}. Let’s not peak before lunch.
    {n}, we’d share our fries with you. That’s big.
    Hello {n}. Whatever happens, there’s pizza.
    Hi {n}. You’re the main character. We’re the comic relief.
    {n}, a tiny frog is rooting for you.
    Hey {n}. An otter somewhere is holding hands with its friend.
    Hi {n}. Did you know cows have best friends? You’re ours.
    {n}, penguins give each other pebbles. Here’s yours.
    Hello {n}. Be like a duck: calm on top, paddling below.
    Hi {n}. A sloth would call today “a bit much.” Take it slow.
    {n}, a golden retriever would vote for you.
    Hey {n}. Bees do a little dance when they find good stuff. You should too.
    Hi {n}. A squirrel just forgot where it put lunch. We all have days.
    {n}, wombats would be impressed by you.
    Hello {n}. Pretend a corgi just ran past. Better, right?
    Hi {n}. The office dog is imaginary, but he loves you.
    {n}, you’ve got big golden retriever in a park energy.
    Hey {n}. If you were a cat, you’d be on the internet.
    Hi {n}. Raccoons eat trash and still feel great about themselves. Be bold.
    {n}, somewhere a kitten just sneezed. Carry on.
    Hello {n}. The pigeon outside thinks you’re a big deal.
    Hi {n}. We checked with the pigeons. You’re in charge today.
    {n}, a pigeon walked into a bodega today like it had a job. Inspiring.
    Hey {n}. Walk like a New York pigeon: no fear, no plan.
    Hi {n}. New York is loud, but you’re lovely.
    {n}, may every crosswalk turn white for you.
    Hello {n}. Today’s mood: bagel with everything.
    Hi {n}. Everything bagel, everything energy.
    {n}, there’s a bagel out there with your name on it.
    Hey {n}. We’d split a bagel with you. The good half.
    Hi {n}. It’s a two cream cheese kind of day.
    {n}, the bodega cat says hi.
    Hello {n}. The bodega cat has opinions, but he likes you.
    Hi {n}. A dollar slice fixes most things.
    {n}, today is brought to you by pizza.
    Hey {n}. You’re cooler than the other side of the pillow.
    Hi {n}. Hydrate, or do as we do and just glow.
    {n}, you’re glowing. Is that the screen? Still counts.
    Hello {n}. Let’s make a list and then lose it.
    Hi {n}. We alphabetized your worries and threw them out.
    {n}, you’re allowed to celebrate tiny wins. You opened the app! Hooray!
    Hey {n}. Gold star for getting here.
    Hi {n}. You sat down. That’s step one. Bravo.
    {n}, opening this counts as exercise.
    Hello {n}. You’ve already done one thing today. This one.
    Hi {n}. Look at us, being professionals.
    {n}, professional face on. Slippers stay.
    Hey {n}. Nobody has to know about the slippers.
    Hi {n}. Business on top, pajamas below. We don’t judge.
    {n}, sweatpants are pants. We looked it up.
    Hello {n}. That’s a great shirt. We’re guessing.
    Hi {n}. Is that a new smile?
    {n}, you smell like success. Or toast.
    Hey {n}. You’re giving “has it together.” Keep it up.
    Hi {n}. Fake it till you bake it. Banana bread, ideally.
    {n}, we baked you a cake. It’s imaginary, but the love is real.
    Hello {n}. Somebody’s wedding cake is being tasted right now. Not fair.
    Hi {n}. We hope today comes with frosting.
    {n}, life is short. Lick the spoon.
    Hey {n}. Second breakfast is a real thing if you believe.
    Hi {n}. Cookies don’t count on days that end in Y.
    {n}, have you tried turning lunch off and on again?
    Hello {n}. Today’s soup is confidence.
    Hi {n}. You’re the extra guacamole of people.
    {n}, you’re worth the extra guacamole.
    Hey {n}. You’re the last slice everybody wants.
    Hi {n}. Be the sprinkles you wish to see in the world.
    {n}, everything’s better with sprinkles. And with you.
    Hello {n}. We put sprinkles on your day. Look closely.
    Hi {n}. You bring the brains, we’ll bring the folders.
    {n}, you do the thinking. We’ll do the clapping.
    Hey {n}. Round of applause for existing.
    Hi {n}. *Tiny applause*
    {n}! *Throws confetti, sweeps it up quietly*
    Hello {n}. *Waves with both hands*
    Hi {n}. *Finger guns*
    {n}! *Does a little spin*
    Hey {n}. *Hands you a very small trophy*
    Hi {n}. *Slides you a cookie under the desk*
    {n}, *whispers* you’re the favorite.
    Hello {n}. *Straightens tie* We’re ready for you.
    Hi {n}. *Happy app noises*
    {n}, knock knock. It’s us. You’ve got this.
    Hey {n}. Why did the bride bring a ladder? To take things to the next level.
    Hi {n}. What do you call two pigeons in love? Lovebirds with attitude.
    {n}, what’s a photographer’s favorite cheese? All of them. Say it.
    Hello {n}. Why did the cake go to the wedding? It was invited in tiers.
    Hi {n}. Two antennas got married. The reception was excellent.
    {n}, why don’t eggs tell jokes? They’d crack up.
    Hey {n}. What’s orange and sounds like a parrot? A carrot.
    Hi {n}. Why did the scarecrow get a prize? Outstanding in his field.
    {n}, what do you call a bear with no teeth? A gummy bear.
    Hello {n}. What do you call a fake noodle? An impasta.
    Hi {n}. Why did the bicycle lie down? It was two tired.
    {n}, what do clouds wear? Thunderwear.
    Hey {n}. What do you call cheese that isn’t yours? Nacho cheese.
    Hi {n}. How do you make a tissue dance? Put a little boogie in it.
    {n}, why did the coffee file a report? It got mugged.
    Hello {n}. What do you call a dog who does magic? A labracadabrador.
    Hi {n}. How does the moon cut its hair? Eclipse it.
    {n}, what did one wall say to the other? Meet you at the corner.
    Hey {n}. Why are fish so smart? They live in schools.
    Hi {n}. What do you call a sleeping dinosaur? A dino-snore.
    {n}, what kind of tree fits in your hand? A palm tree.
    Hello {n}. Why was the math book sad? So many problems.
    Hi {n}. What does a baby computer call its dad? Data.
    {n}, what did the ocean say to the beach? Nothing. It just waved.
    Hey {n}. Why did the banana see a doctor? It wasn’t peeling well.
    Hi {n}. What do you call a happy cowboy? A jolly rancher.
    {n}, how do bees get to school? On the school buzz.
    Hello {n}. Why did the cookie cry? Its mom was a wafer so long.
    Hi {n}. Somewhere, an uncle is practicing his dance moves.
    {n}, every wedding has one aunt who runs the dance floor. Respect her.
    Hey {n}. Somewhere a groom is learning to tie a bow tie. Wish him luck.
    Hi {n}. Today someone will cry at a wedding. It’ll be the DJ.
    {n}, a flower girl somewhere just sat down mid-aisle. Mood.
    Hello {n}. A ring bearer ate a cookie off the floor today. Living the dream.
    Hi {n}. Somebody’s dad is writing a speech. Please send help.
    {n}, love is in the air. So is pollen.
    Hey {n}. People keep falling in love. Great for business.
    Hi {n}. Someone’s about to propose and very sweaty.
    {n}, a very nervous person has a very small box in a pocket right now.
    Hello {n}. Couples are adorable and never know where to put their hands.
    Hi {n}. If you catch the bouquet today, act surprised.
    {n}, you’d be a great wedding guest. First on the dance floor.
    Hey {n}. We’d put you at the fun table.
    Hi {n}. You’re seated at the fun table today.
    {n}, if today had a playlist, you’d be the song everyone runs to.
    Hello {n}. Dance like the aunts are watching.
    Hi {n}. Save us a slice of cake. Or just tell us about it.
    {n}, you may now kiss the to-do list goodbye.
    Hey {n}. Do you take this day to be your lovely wedded day?
    Hi {n}. By the power vested in us, go have fun.
    {n}, speak now or forever hold your snacks.
    Hello {n}. Here’s to you. Clink.
    Hi {n}. Team Blue Haus! Hands in the middle!
    {n}, this haus is happier with you in it.
    Hey {n}. Welcome haus.
    Hi {n}. There’s no place like haus.
    {n}, haus it going?
    Hello {n}. Haus about a snack?
    Hi {n}. Haus party! You’re the first one here.
    {n}, wipe your feet. Kidding. Come in, come in.
    Hey {n}. The haus rules: be nice, share snacks.
    Hi {n}. Everyone in this haus loves you.
    {n}, the kettle’s on. In spirit.
    Hello {n}. Make yourself at haus.
    Hi {n}. High five your partner in crime for us.
    {n}, tell the other one we said hi.
    Hey {n}. You two are our favorite duo after salt and pepper.
    Hi {n}. Teamwork makes the dream work. So does coffee.
    {n}, whoever gets here first picks the music.
    Hello {n}. You’re the peanut butter. Or the jelly. You two decide.
    Hi {n}. Compliment a stranger’s dog today. Doctor’s orders.
    {n}, today’s mission: make one person laugh.
    Hey {n}. Today’s mission: find the best snack in the building.
    Hi {n}. Today’s mission: nothing dramatic, please.
    {n}, today’s challenge: use the word “marvelous” out loud.
    Hello {n}. Text someone a photo of a cat. No context.
    Hi {n}. Go look at the sky for ten seconds. We’ll be here.
    {n}, stand up and wiggle. Great. Sit back down.
    Hey {n}. Unclench your jaw. There we go.
    Hi {n}. Sip some water. Look at you, thriving.
    {n}, text a friend something silly. Then act normal.
    Hello {n}. Take the scenic route to the fridge.
    Hi {n}. Treat yourself like a houseplant: sun, water, kind words.
    {n}, you’re basically a houseplant with feelings. Go get some sun.
    Hey {n}. Be nice to yourself today. You’re our only {n}.
    Hi {n}. We only have one {n}, so please wear a scarf when it’s cold.
    {n}, don’t forget to eat something that isn’t coffee.
    Hello {n}. Coffee isn’t lunch. We’re just saying.
    Hi {n}. That’s your third coffee. We’re not counting. Three.
    {n}, decaf is a choice. Not a good one.
    Hey {n}. Your mug is half full. Like, literally. Go check.
    Hi {n}. Tea or coffee? Wrong answers only.
    {n}, hot drink in hand? Okay, now we can begin.
    Hello {n}. Today is a clean mug. Fill it with something nice.
    Hi {n}. You’re not late. Everybody else is early.
    {n}, right on time. Whatever time it is.
    Hey {n}. No rush. The files aren’t going anywhere.
    Hi {n}. We’ve got all day. Well, until bedtime.
    {n}, nothing here is on fire. We double checked.
    Hello {n}. Everything’s where you left it. We only peeked.
    Hi {n}. We kept the place tidy. You can check under the rug.
    {n}, we didn’t touch anything. It was like that when we got here.
    Hey {n}. All quiet here. Suspiciously quiet.
    Hi {n}. Nothing broke while you were away. We’re so proud.
    {n}, we practiced this hello all night.
    Hello {n}. We had a whole speech ready, and now we’re shy.
    Hi {n}. We wrote you a poem. It’s just “{n}” with a heart.
    {n}, roses are red, violets are blue, we made a sandwich and saved half for you.
    Hey {n}. Roses are red, the sky is blue, this app got happier when it saw you.
    Hi {n}. Is your name Google? Kidding. We know who you are.
    {n}, the laptop’s warm. That means it likes you.
    Hello {n}. Seeing you is like finding a parking spot.
    Hi {n}. If you were a vegetable, you’d be a cute-cumber.
    {n}, you’re one in a melon.
    Hey {n}. Olive you. That’s all.
    Hi {n}. You’re tea-riffic. Sorry. Not sorry.
    {n}, you’re egg-cellent. We’ll stop now.
    Hello {n}. Donut worry, be happy.
    Hi {n}. We think you’re grate. Like cheese.
    {n}, you’re soy amazing.
    Hey {n}. Have an oat-standing day.
    Hi {n}. Lettuce begin.
    {n}, you’re our butter half.
    Hello {n}. Whale hello there.
    Hi {n}. You’re otterly wonderful.
    {n}, you’re turtle-y awesome. Take it slow.
    Hey {n}. Owl always be glad to see you.
    Hi {n}. Bee yourself. It’s working.
    {n}, toad-ally ready when you are.
    Hello {n}. Today will be un-frog-ettable.
    Hi {n}. Seal the deal, then nap like one.
    {n}, llama tell you something: you’re great.
    Hey {n}. Alpaca snacks, you bring the drinks.
    Hi {n}. Whatever you’re about to do, do it with jazz hands.
    {n}, jazz hands. Now. Thank you.
    Hello {n}. You’re the plot twist this day needed.
    Hi {n}. If life gives you lemons, ask for salt and tequila.
    {n}, if life gives you lemons, put them in a bowl. Very chic.
    Hey {n}. When in doubt, add cheese.
    Hi {n}. When in doubt, take a nap and ask again.
    {n}, when in doubt, blame the printer.
    Hello {n}. We don’t have a printer. That’s why we’re so happy.
    Hi {n}. No meetings in here. Just vibes and files.
    {n}, this meeting could have been a cookie.
    Hey {n}. Reply all: “You’re great, {n}.”
    Hi {n}. We told your email you’re in a tunnel.
    {n}, your inbox can wait. It’s not going anywhere, sadly.
    Hello {n}. You’re the only notification we like.
    Hi {n}. Ding! That’s the sound of you being wonderful.
    {n}, you have one new message: hi.
    Hey {n}. Password accepted. Wiggle to continue.
    Hi {n}. Loading your charm… already at 100%.
    {n}, update installed: you’re even better today.
    Hello {n}. No updates needed. You’re perfect as is.
    Hi {n}. Have you tried turning yourself off and on again? It’s called a nap.
    {n}, naps are just updates for people.
    Hey {n}. Robots will never be as cute as you.
    Hi {n}. We’re just an app, standing in front of a person, asking for a click.
    {n}, you complete us. Also, please complete the list.
    Hello {n}. To infinity, and then lunch.
    Hi {n}. May the snacks be with you.
    {n}, here’s looking at you, kiddo.
    Hey {n}. You’re the wind beneath our tabs.
    Hi {n}. You can’t handle the cute.
    {n}, houston, we have a {n}!
    Hello {n}. Elementary, my dear {n}: it’s snack time.
    Hi {n}. Hakuna matata. It means “finish your coffee.”
    {n}, keep calm and pet something fluffy.
    Hey {n}. Not all heroes wear capes. Some wear crocs.
    Hi {n}. Your superpower is showing up and being funny.
    {n}, tiny steps still count. Ask any penguin.
    Hello {n}. You’re braver than you think and cuter than you know.
    Hi {n}. If nobody told you today: good job.
    {n}, somebody is lucky to know you. Us. It’s us.
    Hey {n}. You’re someone’s favorite story to tell.
    Hi {n}. You make hard things look like regular things.
    {n}, the world’s a bit better with you up and about.
    Hello {n}. We’re glad you’re you. The other jobs were taken.
    Hi {n}. Stay weird. It’s going very well.
    {n}, stay curious, stay silly, stay hydrated.
    Hey {n}. Let’s be silly now and serious later. Or never.
    Hi {n}. Today we’re serious. Okay, that’s over.
    {n}, we’re not saying you’re magic. But the lights came on.
    Hello {n}. Go get ’em, tiger. Or whichever animal you are today.
    Hi {n}. Which animal are you today? We’re a sleepy bear.
    {n}, today feels like a sleepy bear day. Honey helps.
    Hey {n}. Go on, wow everybody. Then tell us about it.
    Hi {n}. We’ll be right here if you need us. Literally always.
    {n}, okay, break time. Oh, you just got here? Still.
  `);
  const WEEKDAY = [ // from Sunday
    lines(`Happy Sunday, {n}. Pancakes are basically required.
      Sunday, {n}! Shh. Nobody tell Monday where we are.
      Hi {n}. It’s Sunday. Working? Do it in fuzzy socks.
      Sunday, {n}. The most horizontal day of the week.
      Hello {n}. Sunday’s only rule is soup.
      It’s Sunday, {n}. Move at the speed of brunch.`),
    lines(`Monday, {n}. Let’s ease in, like a cold pool.
      Hi {n}. Monday showed up again. Nobody invited it.
      It’s Monday, {n}. You get an extra cookie for that.
      Monday, {n}. We’ll go first. You drink your coffee.
      Hello {n}. Monday’s bark is worse than its bite.
      Okay {n}, it’s Monday. Nobody make any sudden moves.`),
    lines(`Tuesday, {n}! Monday’s gone. We did it.
      Hi {n}. It’s Tuesday, and legally that means tacos.
      Tuesday, {n}. Basically Monday with better manners.
      Hello {n}. Tuesday tries its best. Let’s be nice to it.
      It’s Tuesday, {n}. Taco now, questions later.
      Happy Tuesday, {n}. Nobody ever says that. We just did.`),
    lines(`Wednesday, {n}. Halfway to pajamas.
      Hi {n}. It’s Wednesday. The camel says hi.
      Wednesday, {n}. The top of the hill! Now we roll down.
      Hello {n}. Wednesday is just a tiny Friday with no confidence.
      It’s Wednesday, {n}. You’ve earned the good snack.
      Happy middle of the week, {n}. Like the cream in the cookie.`),
    lines(`Thursday, {n}. So close we can smell the weekend.
      Hi {n}. Thursday is just Friday’s opening act.
      It’s Thursday, {n}. Act natural. Friday’s right behind it.
      Hello {n}. Thursday: one more sleep.
      Thursday, {n}. Hang in there like a cat on a branch.
      Psst, {n}. It’s almost Friday. Pass it on.`),
    lines(`Friday, {n}! *Little dance*
      Hi {n}. It’s Friday! Everybody’s 20% cuter today.
      Friday, {n}. You made it, and only cried a little.
      Hello {n}. It’s Friday. Eat the good cheese.
      TGIF, {n}. The G stands for “good snacks.”
      It’s Friday, {n}. Your couch is getting excited.`),
    lines(`Saturday, {n}! Somewhere a DJ is warming up.
      Hi {n}. It’s Saturday. Comfy shoes and big smiles.
      Saturday, {n}. Working? You’re a legend. Not working? Also a legend.
      Hello {n}. It’s Saturday. Half the city is getting married.
      Saturday, {n}. Somebody’s uncle is about to breakdance.
      It’s Saturday, {n}. If there’s cake, you know what to do.`),
  ];
  const MONTH = [
    lines(`January, {n}. New year, same cute you.
      Hi {n}. January is forty-seven days long. Bring snacks.
      It’s January, {n}. Your scarf is now part of your personality.
      Hello {n}. How’s the gym? Kidding. How’s the soup?
      January, {n}. Hibernating is a valid plan.`),
    lines(`February, {n}. Short month, big chocolates.
      Hi {n}. It’s February. Half-price candy is coming.
      February, {n}. Tiny month. Huge coat.
      Hello {n}. February is short because it knows it’s cold.
      It’s February, {n}. Somebody’s buying a ring and panicking.`),
    lines(`March, {n}. Coat? No coat? Nobody knows.
      Hi {n}. It’s March. The squirrels are back from vacation.
      March, {n}. All four seasons before lunch.
      Hello {n}. March is winter wearing sunglasses.
      It’s March, {n}. One tulip has been brave. Be the tulip.`),
    lines(`April, {n}. Bring an umbrella and a snack.
      Hi {n}. It’s April. Bless you. Bless you. Bless you.
      April, {n}. The trees are showing off again.
      Hello {n}. It’s April. Even the pigeons are flirting.
      April, {n}. Flowers everywhere. Tissues too.`),
    lines(`May, {n}. We’d like to spend it outside, please.
      Hi {n}. It’s May. Picnic blankets, assemble.
      May, {n}. Everyone’s in love, including the bees.
      Hello {n}. May your May be a yay.
      It’s May, {n}. First iced coffee of the season!`),
    lines(`June, {n}. Everybody and their cousin is getting married.
      Hi {n}. It’s June. Wear sunscreen, you delicate flower.
      June, {n}. The official month of dancing uncles.
      Hello {n}. It’s June. Ice cream is a food group now.
      June, {n}. Long days, short sleeves.`),
    lines(`July, {n}. Stand near something cold.
      Hi {n}. It’s July. We’re all a little bit melted.
      July, {n}. The ice cream truck knows your name.
      Hello {n}. It’s July. The subway is a sauna with stops.
      July, {n}. Watermelon counts as water.`),
    lines(`August, {n}. Too hot to be mad about anything.
      Hi {n}. It’s August. Popsicle for lunch? Popsicle for lunch.
      August, {n}. Even the pigeons are walking in the shade.
      Hello {n}. August is the Sunday of summer.
      It’s August, {n}. Your fan is your best friend now.`),
    lines(`September, {n}. Smells like new pencils.
      Hi {n}. It’s September. Sweater weather is loading.
      September, {n}. Who’s ready to say “cozy” a lot?
      Hello {n}. September: iced coffee, but with a jacket.
      It’s September, {n}. Pumpkin everything has begun.`),
    lines(`October, {n}. Everything is pumpkin. You may be pumpkin.
      Hi {n}. It’s October. Go step on a crunchy leaf.
      October, {n}. The leaves are dressed better than all of us.
      Hello {n}. October is one big cardigan.
      It’s October, {n}. That candy was for the kids. We won’t tell.`),
    lines(`November, {n}. Soup season is in full swing.
      Hi {n}. It’s November. We’re thankful for you and gravy.
      November, {n}. It’s dark at four, but you’re still bright.
      Hello {n}. November is for blankets and second helpings.
      It’s November, {n}. The leftovers will be legendary.`),
    lines(`December, {n}. Hot chocolate is a personality now.
      Hi {n}. It’s December. You’re on the nice list. We checked twice.
      December, {n}. Everyone’s wrapping. Badly. With love.
      Hello {n}. It’s December. Cookies are basically decorations.
      December, {n}. Wear the ugly sweater. Wear it proudly.`),
  ];
  // Fixed days, "month-day".
  const DAYS = {
    '1-1': 'Happy New Year, {n}! You already did great this year.',
    '1-2': 'Hi {n}. How are the resolutions? Same. Pass the cookies.',
    '2-2': 'Happy Groundhog Day, {n}. Again.',
    '2-14': 'Happy Valentine’s Day, {n}. You’re our favorite person to open an app.',
    '2-29': 'It’s a leap day, {n}! A free day. Go wild.',
    '3-14': 'Happy Pi Day, {n}. The best math is round and has a crust.',
    '3-17': 'Happy St. Patrick’s Day, {n}. Lucky us, we got you.',
    '3-20': 'Happy spring, {n}! Unzip the coat. Slowly.',
    '4-1': 'Happy April Fools’, {n}. We deleted everything. (We didn’t!)',
    '4-22': 'Happy Earth Day, {n}. Hug a tree. Ask first.',
    '5-4': 'May the Fourth be with you, {n}.',
    '5-5': 'Happy Cinco de Mayo, {n}. Chips are on us. In spirit.',
    '6-21': 'Longest day of the year, {n}. Pace your snacks.',
    '7-4': 'Happy Fourth, {n}! Hot dog now, fireworks later.',
    '8-19': 'It’s World Photography Day, {n}. So, happy you day!',
    '8-26': 'It’s National Dog Day, {n}. Pet at least one.',
    '10-31': 'Boo, {n}! Did we get you?',
    '11-1': 'Hi {n}. Candy is half price today. Run.',
    '12-21': 'Shortest day of the year, {n}. Perfect excuse for a long nap.',
    '12-24': 'Hi {n}. Somebody’s hiding a ring in a stocking tonight. Shh.',
    '12-25': 'Merry Christmas, {n}! Close the laptop and go eat something.',
    '12-31': 'Last day of the year, {n}. You were the best part.',
  };
  // Thanksgiving: the fourth Thursday of November.
  const special = d => DAYS[`${d.getMonth() + 1}-${d.getDate()}`] || (d.getMonth() === 10 && d.getDay() === 4 && Math.ceil(d.getDate() / 7) === 4 ? 'Happy Thanksgiving, {n}! Thankful for you. And stuffing.' : '');

  // The same shuffle everywhere: no saved state, so both Macs agree and nothing is read or written.
  function shuffled(list, seed) {
    const l = list.slice();
    for (let i = l.length - 1, h = seed; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9 | 0; const j = (h >>> 0) % (i + 1); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  }
  const number = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); // days since 1970, by the clock on the wall
  let deck = null;
  function raw(d) {
    const s = special(d);
    if (s) return s;
    const k = number(d), week = Math.floor((k + 3) / 7);
    // Every tenth day is about the month, every fifth about the weekday.
    if (k % 10 === 7) { const l = MONTH[d.getMonth()]; return l[(Math.floor(k / 10) + d.getFullYear()) % l.length]; }
    if (k % 5 === 1) { const l = WEEKDAY[d.getDay()]; return l[Math.floor(week / 5) % l.length]; }
    if (!deck) deck = shuffled(ANY, 20270101);
    return deck[k % deck.length];
  }
  const of = (name, d = new Date()) => raw(d).replace(/\{n\}/g, name || 'you');
  window.Greetings = { of, raw, number, count: () => ANY.length + WEEKDAY.flat().length + MONTH.flat().length + Object.keys(DAYS).length + 1, all: () => [...ANY, ...WEEKDAY.flat(), ...MONTH.flat(), ...Object.values(DAYS)] };
})();
