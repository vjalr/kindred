"""Default English movie list for Dumb Charades.

"easy" = big, well-known films most people have seen or heard of.
"hard" = older classics and films that are harder to act out.
Groups can add or delete their own titles in the app.
"""

EASY = """
Titanic|Avatar|Jurassic Park|The Lion King|Frozen|Toy Story|Finding Nemo|Shrek|The Incredibles|Up
Inside Out|Coco|Moana|Zootopia|Aladdin|Beauty and the Beast|The Little Mermaid|Cinderella|Tangled|Encanto
Harry Potter|The Lord of the Rings|The Hobbit|Star Wars|Pirates of the Caribbean|The Matrix|Inception|Interstellar|The Dark Knight|Batman Begins
Spider-Man|Iron Man|Black Panther|Captain America|Thor|The Avengers|Avengers: Endgame|Guardians of the Galaxy|Doctor Strange|Ant-Man
Wonder Woman|Superman|Aquaman|Joker|Deadpool|Wolverine|X-Men|Venom|The Batman|Man of Steel
Home Alone|Mrs. Doubtfire|The Mask|Ghostbusters|Back to the Future|E.T.|Jaws|Rocky|Top Gun|Top Gun: Maverick
Mission: Impossible|James Bond|Skyfall|Casino Royale|Fast and Furious|Transformers|Men in Black|Independence Day|Armageddon|Gravity
The Terminator|Terminator 2|Die Hard|Speed|Gladiator|Troy|300|Braveheart|Mad Max|John Wick
Forrest Gump|The Shawshank Redemption|The Godfather|Pulp Fiction|Fight Club|Goodfellas|The Silence of the Lambs|Saving Private Ryan|Schindler's List|The Green Mile
Cast Away|The Truman Show|Catch Me If You Can|The Terminal|The Wolf of Wall Street|The Great Gatsby|La La Land|The Greatest Showman|Mamma Mia!|Grease
Barbie|Oppenheimer|Dune|Wicked|Mean Girls|Legally Blonde|The Devil Wears Prada|Clueless|Pretty Woman|Notting Hill
The Notebook|Love Actually|The Proposal|Crazy Rich Asians|10 Things I Hate About You|Bridget Jones's Diary|When Harry Met Sally|Dirty Dancing|Ghost|Sleepless in Seattle
Jumanji|Night at the Museum|Paddington|Matilda|Charlie and the Chocolate Factory|Willy Wonka|The Jungle Book|Mary Poppins|Despicable Me|Minions
Kung Fu Panda|Madagascar|Ice Age|How to Train Your Dragon|Cars|Ratatouille|WALL-E|Monsters, Inc.|Brave|Luca
The Hunger Games|Twilight|Divergent|The Maze Runner|Fantastic Beasts|The Chronicles of Narnia|Alice in Wonderland|Maleficent|Hook|Peter Pan
Jaws 2|King Kong|Godzilla|Planet of the Apes|Alien|Predator|The Exorcist|The Conjuring|It|A Quiet Place
Get Out|Us|Scream|Halloween|Psycho|The Shining|The Sixth Sense|The Ring|Annabelle|The Nun
Sherlock Holmes|Knives Out|Now You See Me|Ocean's Eleven|The Italian Job|Baby Driver|Inside Man|The Prestige|Shutter Island|Gone Girl
The Social Network|Steve Jobs|The Imitation Game|A Beautiful Mind|Bohemian Rhapsody|Rocketman|Elvis|The Pursuit of Happyness|Hidden Figures|The Blind Side
Slumdog Millionaire|Life of Pi|The Martian|Apollo 13|Armageddon|The Day After Tomorrow|2012|San Andreas|Twister|Everest
Sing|Trolls|The Lego Movie|Bolt|Big Hero 6|Wreck-It Ralph|Hotel Transylvania|Rio|The Secret Life of Pets|Spirited Away
School of Rock|Elf|The Grinch|Home Alone 2|Groundhog Day|Free Guy|The Hangover|Superbad|Bridesmaids|21 Jump Street
Rush Hour|Kung Fu Hustle|Crouching Tiger, Hidden Dragon|Karate Kid|Ip Man|Enter the Dragon|Kill Bill|Pacific Rim|Real Steel|Ready Player One
"""

HARD = """
Casablanca|Gone with the Wind|Citizen Kane|The Wizard of Oz|Singin' in the Rain|Some Like It Hot|Roman Holiday|Breakfast at Tiffany's|Vertigo|Rear Window
North by Northwest|The Sound of Music|West Side Story|My Fair Lady|Ben-Hur|Lawrence of Arabia|Doctor Zhivago|The Ten Commandments|Spartacus|Cleopatra
12 Angry Men|To Kill a Mockingbird|It's a Wonderful Life|Sunset Boulevard|All About Eve|On the Waterfront|Rebel Without a Cause|The Graduate|Bonnie and Clyde|Easy Rider
Taxi Driver|Raging Bull|Apocalypse Now|The Deer Hunter|One Flew Over the Cuckoo's Nest|A Clockwork Orange|2001: A Space Odyssey|Dr. Strangelove|Chinatown|Annie Hall
Blade Runner|Amadeus|Out of Africa|Dances with Wolves|Unforgiven|The Last Emperor|Rain Man|Dead Poets Society|Driving Miss Daisy|Field of Dreams
The Princess Bride|Big|Tootsie|Beetlejuice|Edward Scissorhands|The Breakfast Club|Ferris Bueller's Day Off|Stand by Me|The Goonies|Gremlins
Fargo|The Big Lebowski|No Country for Old Men|There Will Be Blood|Magnolia|Being John Malkovich|Eternal Sunshine of the Spotless Mind|Lost in Translation|Amélie|Memento
The Usual Suspects|Se7en|L.A. Confidential|Heat|Reservoir Dogs|Jackie Brown|Inglourious Basterds|Django Unchained|Once Upon a Time in Hollywood|The Hateful Eight
American Beauty|Good Will Hunting|Rain Man|Philadelphia|Jerry Maguire|As Good as It Gets|Shakespeare in Love|The English Patient|Chicago|Moulin Rouge!
Birdman|Whiplash|Moonlight|The Shape of Water|Parasite|Nomadland|CODA|Everything Everywhere All at Once|Anatomy of a Fall|Poor Things
The Grand Budapest Hotel|Moonrise Kingdom|Fantastic Mr. Fox|Her|Lady Bird|Little Women|Marriage Story|The Favourite|Room|Spotlight
12 Years a Slave|The King's Speech|The Artist|Argo|The Departed|Million Dollar Baby|Crash|Mystic River|Cold Mountain|The Pianist
Black Swan|Requiem for a Dream|Drive|Nightcrawler|Prisoners|Sicario|Arrival|Ex Machina|Children of Men|District 9
Mad Max: Fury Road|Blade Runner 2049|Gattaca|Minority Report|Total Recall|RoboCop|Starship Troopers|The Fifth Element|Contact|Solaris
The Revenant|Brokeback Mountain|Into the Wild|127 Hours|Dallas Buyers Club|Manchester by the Sea|Three Billboards Outside Ebbing, Missouri|The Banshees of Inisherin|Tár|Past Lives
"""


def _parse(blob):
    return [t.strip() for line in blob.strip().splitlines() for t in line.split("|") if t.strip()]


def default_movies():
    seen = {}
    for diff, blob in (("easy", EASY), ("hard", HARD)):
        for t in _parse(blob):
            seen.setdefault(t.lower(), {"title": t, "difficulty": diff})
    return list(seen.values())
