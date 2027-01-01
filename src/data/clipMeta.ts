import type { ClipCatalogMeta } from './exercises';

export const CLIP_META: Record<string, ClipCatalogMeta> = {
  "dumbbell-seated-overhead-tricep-extension": {
    "muscles": [
      {
        "name": "Triceps",
        "share": 1.0
      }
    ],
    "mistakes": [
      {
        "id": "wide",
        "label": "Elbows flare out",
        "region": "elbows"
      },
      {
        "id": "arch",
        "label": "Lower back arches",
        "region": "back"
      },
      {
        "id": "half",
        "label": "Arms do not straighten",
        "region": "elbows"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "cable-bar-pushdown": {
    "muscles": [
      {
        "name": "Triceps",
        "share": 1.0
      },
      {
        "name": "Forearms",
        "share": 0.25
      }
    ],
    "mistakes": [
      {
        "id": "drift",
        "label": "Elbows drift forward",
        "region": "elbows"
      },
      {
        "id": "lean",
        "label": "Leaning on the weight",
        "region": "torso"
      },
      {
        "id": "half",
        "label": "Arms do not straighten",
        "region": "elbows"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "cable-rope-pushdown": {
    "muscles": [
      {
        "name": "Triceps",
        "share": 1.0
      },
      {
        "name": "Forearms",
        "share": 0.25
      }
    ],
    "mistakes": [
      {
        "id": "drift",
        "label": "Elbows drift forward",
        "region": "elbows"
      },
      {
        "id": "lean",
        "label": "Leaning on the weight",
        "region": "torso"
      },
      {
        "id": "half",
        "label": "Arms do not straighten",
        "region": "elbows"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "captains-chair-knee-raise": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Hip Flexors",
        "share": 0.8
      }
    ],
    "mistakes": [
      {
        "id": "shrug",
        "label": "Shoulders creep up to the ears",
        "region": "shoulders"
      },
      {
        "id": "half",
        "label": "Legs lift only a little",
        "region": "hips"
      },
      {
        "id": "swing",
        "label": "Back leaves the pad",
        "region": "back"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "front-plank-on-elbows": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Front Delts",
        "share": 0.4
      },
      {
        "name": "Glutes",
        "share": 0.3
      },
      {
        "name": "Quads",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Head drops forward",
        "region": "neck"
      }
    ],
    "frames": 120,
    "fps": 30
  },
  "decline-crunch": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Obliques",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "neck",
        "label": "Pulling on the neck",
        "region": "neck"
      },
      {
        "id": "half",
        "label": "Only half of the way",
        "region": "torso"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 84,
    "fps": 30
  },
  "cable-wood-chopper": {
    "muscles": [
      {
        "name": "Obliques",
        "share": 1.0
      },
      {
        "name": "Core",
        "share": 0.9
      },
      {
        "name": "Front Delts",
        "share": 0.4
      },
      {
        "name": "Lats",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "arms",
        "label": "Only the arms move",
        "region": "torso"
      },
      {
        "id": "slouch",
        "label": "Upper back slouches",
        "region": "back"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "barbell-incline-bench-press": {
    "muscles": [
      {
        "name": "Chest",
        "share": 0.9
      },
      {
        "name": "Front Delts",
        "share": 0.8
      },
      {
        "name": "Triceps",
        "share": 0.6
      }
    ],
    "mistakes": [
      {
        "id": "flare",
        "label": "Elbows flare out",
        "region": "elbows"
      },
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "chest"
      }
    ],
    "frames": 108,
    "fps": 30
  },
  "barbell-bench-press": {
    "muscles": [
      {
        "name": "Chest",
        "share": 1.0
      },
      {
        "name": "Front Delts",
        "share": 0.6
      },
      {
        "name": "Triceps",
        "share": 0.6
      }
    ],
    "mistakes": [
      {
        "id": "flare",
        "label": "Elbows flare out",
        "region": "elbows"
      },
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "chest"
      },
      {
        "id": "hips",
        "label": "Hips come off the bench",
        "region": "hips"
      }
    ],
    "frames": 108,
    "fps": 30
  },
  "cable-high-to-low-fly": {
    "muscles": [
      {
        "name": "Chest",
        "share": 1.0
      },
      {
        "name": "Front Delts",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "bent",
        "label": "Elbows bend into a press",
        "region": "elbows"
      },
      {
        "id": "slouch",
        "label": "Upper back slouches",
        "region": "back"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "cable-rope-face-pulls": {
    "muscles": [
      {
        "name": "Rear Delts",
        "share": 1.0
      },
      {
        "name": "Upper Back",
        "share": 0.8
      },
      {
        "name": "Traps",
        "share": 0.7
      },
      {
        "name": "Biceps",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "low",
        "label": "Elbows drop",
        "region": "elbows"
      },
      {
        "id": "swing",
        "label": "Leaning back to pull",
        "region": "back"
      },
      {
        "id": "shrug",
        "label": "Shoulders creep up to the ears",
        "region": "shoulders"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "pull-ups": {
    "muscles": [
      {
        "name": "Lats",
        "share": 1.0
      },
      {
        "name": "Upper Back",
        "share": 0.8
      },
      {
        "name": "Biceps",
        "share": 0.7
      },
      {
        "name": "Rear Delts",
        "share": 0.4
      },
      {
        "name": "Forearms",
        "share": 0.5
      },
      {
        "name": "Traps",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Chin stays below the bar",
        "region": "elbows"
      },
      {
        "id": "kick",
        "label": "Legs kick to help",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Chin reaches for the bar",
        "region": "neck"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "wide-grip-lat-pulldown": {
    "muscles": [
      {
        "name": "Lats",
        "share": 1.0
      },
      {
        "name": "Upper Back",
        "share": 0.9
      },
      {
        "name": "Rear Delts",
        "share": 0.5
      },
      {
        "name": "Biceps",
        "share": 0.5
      },
      {
        "name": "Traps",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "swing",
        "label": "Leaning far back",
        "region": "back"
      },
      {
        "id": "half",
        "label": "Bar stops too high",
        "region": "elbows"
      },
      {
        "id": "shrug",
        "label": "Shoulders creep up to the ears",
        "region": "shoulders"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "machine-seated-cable-row": {
    "muscles": [
      {
        "name": "Upper Back",
        "share": 1.0
      },
      {
        "name": "Lats",
        "share": 0.9
      },
      {
        "name": "Rear Delts",
        "share": 0.6
      },
      {
        "name": "Biceps",
        "share": 0.6
      },
      {
        "name": "Traps",
        "share": 0.5
      },
      {
        "name": "Lower Back",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "swing",
        "label": "Leaning far back",
        "region": "back"
      },
      {
        "id": "slouch",
        "label": "Upper back slouches",
        "region": "back"
      },
      {
        "id": "shrug",
        "label": "Shoulders creep up to the ears",
        "region": "shoulders"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "machine-45-degree-back-extension": {
    "muscles": [
      {
        "name": "Lower Back",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.9
      },
      {
        "name": "Hamstrings",
        "share": 0.8
      }
    ],
    "mistakes": [
      {
        "id": "over",
        "label": "Going up too far",
        "region": "back"
      },
      {
        "id": "neck",
        "label": "Head is thrown back",
        "region": "neck"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 114,
    "fps": 30
  },
  "dumbbell-hammer-curl": {
    "muscles": [
      {
        "name": "Biceps",
        "share": 0.9
      },
      {
        "name": "Forearms",
        "share": 0.8
      }
    ],
    "mistakes": [
      {
        "id": "swing",
        "label": "Body swings to help",
        "region": "back"
      },
      {
        "id": "drift",
        "label": "Elbows drift forward",
        "region": "elbows"
      },
      {
        "id": "wrists",
        "label": "Wrists bend back",
        "region": "wrists"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "ez-bar-preacher-curl": {
    "muscles": [
      {
        "name": "Biceps",
        "share": 1.0
      },
      {
        "name": "Forearms",
        "share": 0.5
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Only half of the way",
        "region": "elbows"
      },
      {
        "id": "wrists",
        "label": "Wrists bend back",
        "region": "wrists"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "cable-rope-hammer-curl": {
    "muscles": [
      {
        "name": "Biceps",
        "share": 0.9
      },
      {
        "name": "Forearms",
        "share": 0.8
      }
    ],
    "mistakes": [
      {
        "id": "swing",
        "label": "Body swings to help",
        "region": "back"
      },
      {
        "id": "drift",
        "label": "Elbows drift forward",
        "region": "elbows"
      },
      {
        "id": "wrists",
        "label": "Wrists bend back",
        "region": "wrists"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "ez-bar-reverse-preacher-curl": {
    "muscles": [
      {
        "name": "Forearms",
        "share": 1.0
      },
      {
        "name": "Biceps",
        "share": 0.7
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Only half of the way",
        "region": "elbows"
      },
      {
        "id": "wrists",
        "label": "Wrists bend back",
        "region": "wrists"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "selectorized-overhead-press-machine": {
    "muscles": [
      {
        "name": "Front Delts",
        "share": 1.0
      },
      {
        "name": "Side Delts",
        "share": 0.7
      },
      {
        "name": "Triceps",
        "share": 0.7
      },
      {
        "name": "Traps",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "arch",
        "label": "Lower back arches",
        "region": "back"
      },
      {
        "id": "half",
        "label": "Arms stop short",
        "region": "elbows"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "machine-lateral-raise": {
    "muscles": [
      {
        "name": "Side Delts",
        "share": 1.0
      },
      {
        "name": "Front Delts",
        "share": 0.3
      },
      {
        "name": "Traps",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "shrug",
        "label": "Shoulders creep up to the ears",
        "region": "shoulders"
      },
      {
        "id": "high",
        "label": "Arms go too high",
        "region": "shoulders"
      },
      {
        "id": "bent",
        "label": "Elbows bend too much",
        "region": "elbows"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "reverse-pec-deck": {
    "muscles": [
      {
        "name": "Rear Delts",
        "share": 1.0
      },
      {
        "name": "Upper Back",
        "share": 0.7
      },
      {
        "name": "Traps",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "bent",
        "label": "Elbows bend into a press",
        "region": "elbows"
      },
      {
        "id": "far",
        "label": "Arms go too far back",
        "region": "shoulders"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "machine-leg-extension": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Knees do not straighten",
        "region": "knees"
      },
      {
        "id": "lift",
        "label": "Back leaves the pad",
        "region": "back"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "lying-leg-curl": {
    "muscles": [
      {
        "name": "Hamstrings",
        "share": 1.0
      },
      {
        "name": "Calves",
        "share": 0.35
      },
      {
        "name": "Glutes",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Only half of the way",
        "region": "knees"
      },
      {
        "id": "lift",
        "label": "Hips lift to help",
        "region": "hips"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "machine-seated-calf-raise": {
    "muscles": [
      {
        "name": "Calves",
        "share": 1.0
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Heels rise only half of the way",
        "region": "feet"
      },
      {
        "id": "soft",
        "label": "Body rocks forward",
        "region": "torso"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 84,
    "fps": 30
  },
  "machine-horizontal-leg-press": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.75
      },
      {
        "name": "Adductors",
        "share": 0.4
      },
      {
        "name": "Hamstrings",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "knees",
        "label": "Knees cave in",
        "region": "knees"
      },
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "knees"
      }
    ],
    "frames": 114,
    "fps": 30
  },
  "incline-treadmill-walk": {
    "muscles": [
      {
        "name": "Quads",
        "share": 0.8
      },
      {
        "name": "Glutes",
        "share": 0.8
      },
      {
        "name": "Hamstrings",
        "share": 0.7
      },
      {
        "name": "Calves",
        "share": 0.9
      }
    ],
    "mistakes": [
      {
        "id": "stride",
        "label": "Foot lands too far in front",
        "region": "feet"
      },
      {
        "id": "slouch",
        "label": "Upper back slouches",
        "region": "back"
      }
    ],
    "frames": 33,
    "fps": 30
  },
  "arm-circles-front-back": {
    "muscles": [
      {
        "name": "Side Delts",
        "share": 1.0
      },
      {
        "name": "Front Delts",
        "share": 0.7
      },
      {
        "name": "Rear Delts",
        "share": 0.7
      },
      {
        "name": "Traps",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "arch",
        "label": "Lower back arches",
        "region": "back"
      },
      {
        "id": "neck",
        "label": "Head drops forward",
        "region": "neck"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 78,
    "fps": 30
  },
  "cat-camel": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Lower Back",
        "share": 0.8
      },
      {
        "name": "Upper Back",
        "share": 0.6
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Back moves only a little",
        "region": "back"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 150,
    "fps": 30
  },
  "bird-dog": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.8
      },
      {
        "name": "Lower Back",
        "share": 0.7
      },
      {
        "name": "Front Delts",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "arch",
        "label": "Lower back arches",
        "region": "back"
      },
      {
        "id": "open",
        "label": "Hips roll open",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Head drops forward",
        "region": "neck"
      }
    ],
    "frames": 180,
    "fps": 30
  },
  "dead-bug": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Hip Flexors",
        "share": 0.5
      },
      {
        "name": "Front Delts",
        "share": 0.2
      }
    ],
    "mistakes": [
      {
        "id": "arch",
        "label": "Lower back lifts off the floor",
        "region": "back"
      },
      {
        "id": "neck",
        "label": "Chin is pulled to the chest",
        "region": "neck"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 168,
    "fps": 30
  },
  "push-up": {
    "muscles": [
      {
        "name": "Chest",
        "share": 1.0
      },
      {
        "name": "Triceps",
        "share": 0.8
      },
      {
        "name": "Front Delts",
        "share": 0.7
      },
      {
        "name": "Core",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "elbows"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "scapular-pull-up": {
    "muscles": [
      {
        "name": "Traps",
        "share": 0.8
      },
      {
        "name": "Upper Back",
        "share": 1.0
      },
      {
        "name": "Lats",
        "share": 0.7
      }
    ],
    "mistakes": [
      {
        "id": "neck",
        "label": "Head pokes forward",
        "region": "neck"
      },
      {
        "id": "knees",
        "label": "Knees pull up",
        "region": "hips"
      }
    ],
    "frames": 84,
    "fps": 30
  },
  "straight-arm-lat-pulldown": {
    "muscles": [
      {
        "name": "Lats",
        "share": 1.0
      },
      {
        "name": "Triceps",
        "share": 0.4
      },
      {
        "name": "Chest",
        "share": 0.3
      },
      {
        "name": "Rear Delts",
        "share": 0.3
      },
      {
        "name": "Core",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "bent",
        "label": "Elbows bend, it becomes a pushdown",
        "region": "elbows"
      },
      {
        "id": "slouch",
        "label": "Upper back slouches",
        "region": "back"
      },
      {
        "id": "swing",
        "label": "Body swings to help",
        "region": "back"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "dumbbell-curl": {
    "muscles": [
      {
        "name": "Biceps",
        "share": 1.0
      },
      {
        "name": "Forearms",
        "share": 0.5
      }
    ],
    "mistakes": [
      {
        "id": "swing",
        "label": "Body swings to help",
        "region": "back"
      },
      {
        "id": "drift",
        "label": "Elbows drift forward",
        "region": "elbows"
      },
      {
        "id": "wrists",
        "label": "Wrists bend back",
        "region": "wrists"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "band-external-rotation": {
    "muscles": [
      {
        "name": "Rear Delts",
        "share": 1.0
      },
      {
        "name": "Upper Back",
        "share": 0.5
      }
    ],
    "mistakes": [
      {
        "id": "away",
        "label": "Elbow leaves the side",
        "region": "elbows"
      },
      {
        "id": "half",
        "label": "Only half of the way",
        "region": "arms"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "leg-swings-front-to-back": {
    "muscles": [
      {
        "name": "Hip Flexors",
        "share": 1.0
      },
      {
        "name": "Hamstrings",
        "share": 0.8
      },
      {
        "name": "Glutes",
        "share": 0.6
      }
    ],
    "mistakes": [
      {
        "id": "slouch",
        "label": "Upper back slouches",
        "region": "back"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 57,
    "fps": 30
  },
  "bodyweight-squat": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.85
      },
      {
        "name": "Adductors",
        "share": 0.5
      },
      {
        "name": "Hamstrings",
        "share": 0.35
      }
    ],
    "mistakes": [
      {
        "id": "knees",
        "label": "Knees cave in",
        "region": "knees"
      },
      {
        "id": "heels",
        "label": "Heels come off the floor",
        "region": "feet"
      },
      {
        "id": "back",
        "label": "Back rounds",
        "region": "back"
      }
    ],
    "frames": 120,
    "fps": 30
  },
  "incline-push-up": {
    "muscles": [
      {
        "name": "Chest",
        "share": 1.0
      },
      {
        "name": "Triceps",
        "share": 0.8
      },
      {
        "name": "Front Delts",
        "share": 0.7
      },
      {
        "name": "Core",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "elbows"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "bodyweight-knee-push-ups": {
    "muscles": [
      {
        "name": "Chest",
        "share": 1.0
      },
      {
        "name": "Triceps",
        "share": 0.8
      },
      {
        "name": "Front Delts",
        "share": 0.7
      },
      {
        "name": "Core",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "elbows"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "push-up-plus": {
    "muscles": [
      {
        "name": "Front Delts",
        "share": 0.7
      },
      {
        "name": "Chest",
        "share": 0.6
      },
      {
        "name": "Core",
        "share": 0.4
      },
      {
        "name": "Upper Back",
        "share": 0.5
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Head drops forward",
        "region": "neck"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "diamond-push-ups": {
    "muscles": [
      {
        "name": "Triceps",
        "share": 1.0
      },
      {
        "name": "Chest",
        "share": 0.8
      },
      {
        "name": "Front Delts",
        "share": 0.6
      },
      {
        "name": "Core",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "elbows"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "wide-push-up": {
    "muscles": [
      {
        "name": "Chest",
        "share": 1.0
      },
      {
        "name": "Front Delts",
        "share": 0.7
      },
      {
        "name": "Triceps",
        "share": 0.5
      },
      {
        "name": "Core",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "elbows"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "decline-push-up": {
    "muscles": [
      {
        "name": "Chest",
        "share": 0.9
      },
      {
        "name": "Front Delts",
        "share": 0.9
      },
      {
        "name": "Triceps",
        "share": 0.7
      },
      {
        "name": "Core",
        "share": 0.5
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "elbows"
      }
    ],
    "frames": 90,
    "fps": 30
  },
  "archer-push-up": {
    "muscles": [
      {
        "name": "Chest",
        "share": 1.0
      },
      {
        "name": "Triceps",
        "share": 0.8
      },
      {
        "name": "Front Delts",
        "share": 0.7
      },
      {
        "name": "Core",
        "share": 0.5
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "elbows"
      }
    ],
    "frames": 180,
    "fps": 30
  },
  "pike-push-up": {
    "muscles": [
      {
        "name": "Front Delts",
        "share": 1.0
      },
      {
        "name": "Side Delts",
        "share": 0.6
      },
      {
        "name": "Triceps",
        "share": 0.8
      },
      {
        "name": "Traps",
        "share": 0.3
      },
      {
        "name": "Core",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "elbows"
      },
      {
        "id": "flare",
        "label": "Elbows flare out",
        "region": "elbows"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "parallel-bar-dips": {
    "muscles": [
      {
        "name": "Chest",
        "share": 1.0
      },
      {
        "name": "Triceps",
        "share": 0.9
      },
      {
        "name": "Front Delts",
        "share": 0.6
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "elbows"
      },
      {
        "id": "shrug",
        "label": "Shoulders creep up to the ears",
        "region": "shoulders"
      },
      {
        "id": "flare",
        "label": "Elbows flare out",
        "region": "elbows"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "plyometric-push-up-test": {
    "muscles": [
      {
        "name": "Chest",
        "share": 1.0
      },
      {
        "name": "Triceps",
        "share": 0.9
      },
      {
        "name": "Front Delts",
        "share": 0.8
      },
      {
        "name": "Core",
        "share": 0.5
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Head drops forward",
        "region": "neck"
      }
    ],
    "frames": 72,
    "fps": 30
  },
  "dead-hang": {
    "muscles": [
      {
        "name": "Forearms",
        "share": 1.0
      },
      {
        "name": "Lats",
        "share": 0.4
      },
      {
        "name": "Upper Back",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "neck",
        "label": "Head pokes forward",
        "region": "neck"
      },
      {
        "id": "knees",
        "label": "Knees pull up",
        "region": "hips"
      }
    ],
    "frames": 120,
    "fps": 30
  },
  "inverted-row": {
    "muscles": [
      {
        "name": "Upper Back",
        "share": 1.0
      },
      {
        "name": "Lats",
        "share": 0.8
      },
      {
        "name": "Rear Delts",
        "share": 0.7
      },
      {
        "name": "Biceps",
        "share": 0.6
      },
      {
        "name": "Core",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "half",
        "label": "Chest stays far from the bar",
        "region": "chest"
      },
      {
        "id": "neck",
        "label": "Head drops forward",
        "region": "neck"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "foot-assisted-pull-up": {
    "muscles": [
      {
        "name": "Lats",
        "share": 1.0
      },
      {
        "name": "Upper Back",
        "share": 0.8
      },
      {
        "name": "Biceps",
        "share": 0.7
      },
      {
        "name": "Rear Delts",
        "share": 0.4
      },
      {
        "name": "Forearms",
        "share": 0.5
      },
      {
        "name": "Traps",
        "share": 0.3
      },
      {
        "name": "Quads",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Chin stays below the bar",
        "region": "elbows"
      },
      {
        "id": "neck",
        "label": "Chin reaches for the bar",
        "region": "neck"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 108,
    "fps": 30
  },
  "band-assisted-pull-up": {
    "muscles": [
      {
        "name": "Lats",
        "share": 1.0
      },
      {
        "name": "Upper Back",
        "share": 0.8
      },
      {
        "name": "Biceps",
        "share": 0.7
      },
      {
        "name": "Rear Delts",
        "share": 0.4
      },
      {
        "name": "Forearms",
        "share": 0.5
      },
      {
        "name": "Traps",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Chin stays below the bar",
        "region": "elbows"
      },
      {
        "id": "neck",
        "label": "Chin reaches for the bar",
        "region": "neck"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "chin-ups": {
    "muscles": [
      {
        "name": "Lats",
        "share": 1.0
      },
      {
        "name": "Biceps",
        "share": 0.9
      },
      {
        "name": "Upper Back",
        "share": 0.7
      },
      {
        "name": "Forearms",
        "share": 0.5
      },
      {
        "name": "Chest",
        "share": 0.2
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Chin stays below the bar",
        "region": "elbows"
      },
      {
        "id": "kick",
        "label": "Legs kick to help",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Chin reaches for the bar",
        "region": "neck"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "wide-grip-pull-up": {
    "muscles": [
      {
        "name": "Lats",
        "share": 1.0
      },
      {
        "name": "Upper Back",
        "share": 0.9
      },
      {
        "name": "Biceps",
        "share": 0.5
      },
      {
        "name": "Rear Delts",
        "share": 0.5
      },
      {
        "name": "Forearms",
        "share": 0.5
      },
      {
        "name": "Traps",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Chin stays below the bar",
        "region": "elbows"
      },
      {
        "id": "kick",
        "label": "Legs kick to help",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Chin reaches for the bar",
        "region": "neck"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "l-sit-pull-up": {
    "muscles": [
      {
        "name": "Lats",
        "share": 1.0
      },
      {
        "name": "Upper Back",
        "share": 0.8
      },
      {
        "name": "Biceps",
        "share": 0.7
      },
      {
        "name": "Rear Delts",
        "share": 0.4
      },
      {
        "name": "Forearms",
        "share": 0.5
      },
      {
        "name": "Traps",
        "share": 0.3
      },
      {
        "name": "Core",
        "share": 0.7
      },
      {
        "name": "Hip Flexors",
        "share": 0.6
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Chin stays below the bar",
        "region": "elbows"
      },
      {
        "id": "legs",
        "label": "Legs drop",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Chin reaches for the bar",
        "region": "neck"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "weighted-pull-ups": {
    "muscles": [
      {
        "name": "Lats",
        "share": 1.0
      },
      {
        "name": "Upper Back",
        "share": 0.8
      },
      {
        "name": "Biceps",
        "share": 0.7
      },
      {
        "name": "Rear Delts",
        "share": 0.4
      },
      {
        "name": "Forearms",
        "share": 0.5
      },
      {
        "name": "Traps",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Chin stays below the bar",
        "region": "elbows"
      },
      {
        "id": "neck",
        "label": "Chin reaches for the bar",
        "region": "neck"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "muscle-up": {
    "muscles": [
      {
        "name": "Lats",
        "share": 1.0
      },
      {
        "name": "Triceps",
        "share": 0.8
      },
      {
        "name": "Chest",
        "share": 0.7
      },
      {
        "name": "Upper Back",
        "share": 0.7
      },
      {
        "name": "Biceps",
        "share": 0.5
      },
      {
        "name": "Core",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "kick",
        "label": "Legs kick to help",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Chin reaches for the bar",
        "region": "neck"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 144,
    "fps": 30
  },
  "hand-plank": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Front Delts",
        "share": 0.5
      },
      {
        "name": "Triceps",
        "share": 0.3
      },
      {
        "name": "Glutes",
        "share": 0.3
      },
      {
        "name": "Quads",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Head drops forward",
        "region": "neck"
      }
    ],
    "frames": 120,
    "fps": 30
  },
  "elbow-side-plank": {
    "muscles": [
      {
        "name": "Obliques",
        "share": 1.0
      },
      {
        "name": "Core",
        "share": 0.9
      },
      {
        "name": "Glutes",
        "share": 0.4
      },
      {
        "name": "Abductors",
        "share": 0.5
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips drop",
        "region": "hips"
      },
      {
        "id": "roll",
        "label": "Chest rolls forward",
        "region": "torso"
      },
      {
        "id": "neck",
        "label": "Head drops forward",
        "region": "neck"
      }
    ],
    "frames": 120,
    "fps": 30
  },
  "hollow-body-hold": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Hip Flexors",
        "share": 0.4
      },
      {
        "name": "Obliques",
        "share": 0.4
      },
      {
        "name": "Hip Flexors",
        "share": 0.6
      }
    ],
    "mistakes": [
      {
        "id": "arch",
        "label": "Lower back lifts off the floor",
        "region": "back"
      },
      {
        "id": "neck",
        "label": "Chin is pulled to the chest",
        "region": "neck"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 120,
    "fps": 30
  },
  "hanging-knee-raises": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Hip Flexors",
        "share": 0.8
      },
      {
        "name": "Forearms",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Legs lift only a little",
        "region": "hips"
      },
      {
        "id": "swing",
        "label": "Body swings",
        "region": "torso"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "lying-straight-leg-raise": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Hip Flexors",
        "share": 0.8
      }
    ],
    "mistakes": [
      {
        "id": "arch",
        "label": "Lower back lifts off the floor",
        "region": "back"
      },
      {
        "id": "neck",
        "label": "Chin is pulled to the chest",
        "region": "neck"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 108,
    "fps": 30
  },
  "hanging-leg-raise": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Hip Flexors",
        "share": 0.9
      },
      {
        "name": "Forearms",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Legs lift only a little",
        "region": "hips"
      },
      {
        "id": "swing",
        "label": "Body swings",
        "region": "torso"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "l-sit-hold-parallel-bars": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Hip Flexors",
        "share": 0.9
      },
      {
        "name": "Quads",
        "share": 0.5
      },
      {
        "name": "Triceps",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "shrug",
        "label": "Shoulders creep up to the ears",
        "region": "shoulders"
      },
      {
        "id": "slouch",
        "label": "Upper back slouches",
        "region": "back"
      }
    ],
    "frames": 120,
    "fps": 30
  },
  "bench-dragon-flag": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Lats",
        "share": 0.4
      },
      {
        "name": "Hip Flexors",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "arch",
        "label": "Lower back arches",
        "region": "back"
      },
      {
        "id": "neck",
        "label": "Chin is pulled to the chest",
        "region": "neck"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 132,
    "fps": 30
  },
  "toes-to-bar": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Hip Flexors",
        "share": 0.9
      },
      {
        "name": "Lats",
        "share": 0.5
      },
      {
        "name": "Forearms",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Legs lift only a little",
        "region": "hips"
      },
      {
        "id": "swing",
        "label": "Body swings",
        "region": "torso"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "bodyweight-box-squat": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.9
      },
      {
        "name": "Adductors",
        "share": 0.4
      },
      {
        "name": "Hamstrings",
        "share": 0.35
      }
    ],
    "mistakes": [
      {
        "id": "knees",
        "label": "Knees cave in",
        "region": "knees"
      },
      {
        "id": "heels",
        "label": "Heels come off the floor",
        "region": "feet"
      },
      {
        "id": "back",
        "label": "Back rounds",
        "region": "back"
      }
    ],
    "frames": 132,
    "fps": 30
  },
  "bodyweight-reverse-lunge": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.9
      },
      {
        "name": "Hamstrings",
        "share": 0.45
      },
      {
        "name": "Adductors",
        "share": 0.4
      },
      {
        "name": "Calves",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "knees",
        "label": "Knees cave in",
        "region": "knees"
      },
      {
        "id": "lean",
        "label": "Torso tips over the front leg",
        "region": "torso"
      },
      {
        "id": "half",
        "label": "Back knee stays too high",
        "region": "knees"
      }
    ],
    "frames": 108,
    "fps": 30
  },
  "wall-sit": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.6
      },
      {
        "name": "Adductors",
        "share": 0.4
      },
      {
        "name": "Calves",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "high",
        "label": "Sitting too high",
        "region": "hips"
      },
      {
        "id": "lean",
        "label": "Back leaves the wall",
        "region": "torso"
      },
      {
        "id": "knees",
        "label": "Knees cave in",
        "region": "knees"
      }
    ],
    "frames": 120,
    "fps": 30
  },
  "pause-squat": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.9
      },
      {
        "name": "Adductors",
        "share": 0.5
      },
      {
        "name": "Lower Back",
        "share": 0.4
      },
      {
        "name": "Hamstrings",
        "share": 0.35
      }
    ],
    "mistakes": [
      {
        "id": "knees",
        "label": "Knees cave in",
        "region": "knees"
      },
      {
        "id": "lean",
        "label": "Chest falls forward",
        "region": "torso"
      },
      {
        "id": "half",
        "label": "Squat is too shallow",
        "region": "hips"
      }
    ],
    "frames": 156,
    "fps": 30
  },
  "bulgarian-split-squat": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.9
      },
      {
        "name": "Hamstrings",
        "share": 0.45
      },
      {
        "name": "Adductors",
        "share": 0.4
      },
      {
        "name": "Calves",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "knees",
        "label": "Knees cave in",
        "region": "knees"
      },
      {
        "id": "lean",
        "label": "Torso tips over the front leg",
        "region": "torso"
      },
      {
        "id": "half",
        "label": "Back knee stays too high",
        "region": "knees"
      }
    ],
    "frames": 114,
    "fps": 30
  },
  "cossack-squat": {
    "muscles": [
      {
        "name": "Adductors",
        "share": 1.0
      },
      {
        "name": "Quads",
        "share": 0.9
      },
      {
        "name": "Glutes",
        "share": 0.85
      },
      {
        "name": "Hamstrings",
        "share": 0.35
      }
    ],
    "mistakes": [
      {
        "id": "knees",
        "label": "Knees cave in",
        "region": "knees"
      },
      {
        "id": "back",
        "label": "Back rounds",
        "region": "back"
      },
      {
        "id": "half",
        "label": "Not deep enough",
        "region": "hips"
      }
    ],
    "frames": 192,
    "fps": 30
  },
  "assisted-pistol-squat": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.9
      },
      {
        "name": "Adductors",
        "share": 0.4
      },
      {
        "name": "Hip Flexors",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "knees",
        "label": "Knee caves in",
        "region": "knees"
      },
      {
        "id": "back",
        "label": "Back rounds",
        "region": "back"
      },
      {
        "id": "half",
        "label": "Not deep enough",
        "region": "hips"
      }
    ],
    "frames": 132,
    "fps": 30
  },
  "sissy-squat": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      },
      {
        "name": "Hip Flexors",
        "share": 0.4
      },
      {
        "name": "Core",
        "share": 0.35
      }
    ],
    "mistakes": [
      {
        "id": "knees",
        "label": "Knees cave in",
        "region": "knees"
      },
      {
        "id": "half",
        "label": "Not deep enough",
        "region": "hips"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 114,
    "fps": 30
  },
  "pistol-squat": {
    "muscles": [
      {
        "name": "Quads",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.9
      },
      {
        "name": "Adductors",
        "share": 0.4
      },
      {
        "name": "Hip Flexors",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "knees",
        "label": "Knee caves in",
        "region": "knees"
      },
      {
        "id": "back",
        "label": "Back rounds",
        "region": "back"
      },
      {
        "id": "half",
        "label": "Not deep enough",
        "region": "hips"
      }
    ],
    "frames": 132,
    "fps": 30
  },
  "nordic-hamstring-curl": {
    "muscles": [
      {
        "name": "Hamstrings",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.4
      },
      {
        "name": "Calves",
        "share": 0.3
      },
      {
        "name": "Lower Back",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "hips",
        "label": "Hips bend",
        "region": "hips"
      },
      {
        "id": "half",
        "label": "Stopping too early",
        "region": "knees"
      }
    ],
    "frames": 138,
    "fps": 30
  },
  "seated-wrist-flexor-stretch": {
    "muscles": [
      {
        "name": "Forearms",
        "share": 1.0
      }
    ],
    "mistakes": [
      {
        "id": "slouch",
        "label": "Upper back slouches",
        "region": "back"
      },
      {
        "id": "half",
        "label": "Not far enough",
        "region": "wrists"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 162,
    "fps": 30
  },
  "seated-wrist-extensor-stretch": {
    "muscles": [
      {
        "name": "Forearms",
        "share": 1.0
      }
    ],
    "mistakes": [
      {
        "id": "slouch",
        "label": "Upper back slouches",
        "region": "back"
      },
      {
        "id": "half",
        "label": "Not far enough",
        "region": "wrists"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 162,
    "fps": 30
  },
  "standing-wall-shoulder-opening-stretch": {
    "muscles": [
      {
        "name": "Chest",
        "share": 1.0
      },
      {
        "name": "Front Delts",
        "share": 0.8
      },
      {
        "name": "Biceps",
        "share": 0.5
      }
    ],
    "mistakes": [
      {
        "id": "shrug",
        "label": "Shoulders creep up to the ears",
        "region": "shoulders"
      },
      {
        "id": "half",
        "label": "Not far enough",
        "region": "torso"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 180,
    "fps": 30
  },
  "hip-circles": {
    "muscles": [
      {
        "name": "Abductors",
        "share": 1.0
      },
      {
        "name": "Hip Flexors",
        "share": 0.7
      },
      {
        "name": "Glutes",
        "share": 0.6
      }
    ],
    "mistakes": [
      {
        "id": "side",
        "label": "Body leans away",
        "region": "torso"
      },
      {
        "id": "slouch",
        "label": "Upper back slouches",
        "region": "back"
      },
      {
        "id": "tempo",
        "label": "Rushing the reps",
        "region": "torso"
      }
    ],
    "frames": 102,
    "fps": 30
  },
  "rkc-plank": {
    "muscles": [
      {
        "name": "Core",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.8
      },
      {
        "name": "Quads",
        "share": 0.6
      },
      {
        "name": "Front Delts",
        "share": 0.4
      },
      {
        "name": "Obliques",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips sag",
        "region": "hips"
      },
      {
        "id": "pike",
        "label": "Hips are too high",
        "region": "hips"
      },
      {
        "id": "neck",
        "label": "Head drops forward",
        "region": "neck"
      }
    ],
    "frames": 120,
    "fps": 30
  },
  "copenhagen-plank": {
    "muscles": [
      {
        "name": "Adductors",
        "share": 1.0
      },
      {
        "name": "Obliques",
        "share": 0.8
      },
      {
        "name": "Core",
        "share": 0.7
      },
      {
        "name": "Glutes",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "sag",
        "label": "Hips drop",
        "region": "hips"
      },
      {
        "id": "roll",
        "label": "Chest rolls forward",
        "region": "torso"
      },
      {
        "id": "neck",
        "label": "Head drops forward",
        "region": "neck"
      }
    ],
    "frames": 108,
    "fps": 30
  },
  "bench-dips": {
    "muscles": [
      {
        "name": "Triceps",
        "share": 1.0
      },
      {
        "name": "Front Delts",
        "share": 0.6
      },
      {
        "name": "Chest",
        "share": 0.4
      }
    ],
    "mistakes": [
      {
        "id": "half",
        "label": "Only half of the way down",
        "region": "elbows"
      },
      {
        "id": "shrug",
        "label": "Shoulders creep up to the ears",
        "region": "shoulders"
      },
      {
        "id": "flare",
        "label": "Elbows flare out",
        "region": "elbows"
      }
    ],
    "frames": 96,
    "fps": 30
  },
  "eccentric-nordic-assisted": {
    "muscles": [
      {
        "name": "Hamstrings",
        "share": 1.0
      },
      {
        "name": "Glutes",
        "share": 0.4
      },
      {
        "name": "Calves",
        "share": 0.3
      },
      {
        "name": "Lower Back",
        "share": 0.3
      }
    ],
    "mistakes": [
      {
        "id": "hips",
        "label": "Hips bend",
        "region": "hips"
      },
      {
        "id": "half",
        "label": "Stopping too early",
        "region": "knees"
      }
    ],
    "frames": 168,
    "fps": 30
  }
};
