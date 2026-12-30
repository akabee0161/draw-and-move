# Moving Drawings and Coloring (うごくおえかき・ぬりえ, draw-and-move)

Draw or color a picture and watch it come to life. An educational game for ages 2 and up; no reading needed.

*[日本語の README](README.md)*

▶ [Play](https://ankardo.com/play/draw-and-move/) (tablet, phone in landscape, or PC; free, with no ads or sign-up; in Japanese)

<img src="https://ankardo.com/screenshots/draw-and-move/01.png" width="480" alt="Moving Drawings and Coloring">

## How to play

- Choose drawing or coloring on the start screen
- Draw or color with a finger, then press the check button to bring the picture to life
- It swims in the sea, flies in the sky, and hops in the field
- Press and hold the top-left button to go back to the start screen

## Development

Built from the template and assets shared by the educational games on [Ankardo](https://github.com/akabee0161/ankardo), in TypeScript with Vite.

```bash
npx npm@10 ci   # install with npm 10, the version CI uses
npm run dev     # development server
npm test        # tests
npm run build   # type check and build
```

| Path | Contents |
|---|---|
| `src/game/` | The gameplay of this game |
| `src/common/` | Code shared by the educational games (sound, screens, long press), copied from the template |
| `public/chiiku/` | Shared pictures and voices, copied from ankardo; not edited here |

GitHub Actions publishes a preview when changes are merged to `develop`, and the live version when they are merged to `main`.

## Documentation (in Japanese)

- [Development guide](docs/development.md): how it is built, and things to watch out for

## License and credits

- Voices: VOICEVOX:ずんだもん (Zundamon)
- Sources and terms of the assets: [`public/chiiku/CREDITS.md`](public/chiiku/CREDITS.md) (in Japanese)
