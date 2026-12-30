# The Projects District

On Genesis, south of the square, every project that builds on Solana Classic can have a house. Players see its name on the street, walk in, read about it and open its website.

A building costs nothing. It is not an advertisement for a price or a sale, and it does not mean that Classic City has checked the project.

Only projects that ask for it get a house. If yours is here and you want it changed or gone, say so and it will be done.

## The short way

[Fill in this form](https://github.com/Aidev-42/classic-city/issues/new?template=project.yml), or write to [@PlayClassicCity](https://x.com/PlayClassicCity). No code needed.

## Add it yourself

1. Open [`game/projects.json`](../game/projects.json) and add one entry at the end:

```json
{
  "name": "My Project",
  "short": "What it does, in one line",
  "about": "Two or three simple sentences for somebody who has never heard of it.",
  "color": "#2f8f6b",
  "logo": "my-project.png",
  "website": "https://example.org",
  "x": "https://x.com/example",
  "github": "https://github.com/example/my-project"
}
```

2. If you have a logo, put it into `game/logos/`: a square PNG, WebP or JPG, 256 by 256 pixels, 60 KB at most. Without one the house shows the first letters of the name.
3. Run `npm run build`. It checks the list and says what is wrong, with the name of the project.
4. Send a pull request.

| Field | |
| --- | --- |
| `name` | needed, 28 letters at most |
| `short` | needed, 60 letters at most, no full stop at the end |
| `about` | needed, 320 letters at most |
| `color` | the color of the signs, such as `#2f8f6b` |
| `logo` | the name of a file in `game/logos/` |
| `website`, `x`, `github` | at least one, each starts with `https://` |

The order in the list is the order of the houses: the first ones stand closest to the square. There are always at least six lots, and the district grows up to twelve.

## What does not belong here

- a project whose makers did not ask for it
- a project that asks players for the words of their wallet
- text about prices, profits or sales
- a logo that is not yours

Whoever runs a copy of the game decides which projects stand in it.
