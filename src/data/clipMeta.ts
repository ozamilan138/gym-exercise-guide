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
  }
};
