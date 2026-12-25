"use client";

import { useState } from "react";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import {
  BOTTOMS,
  CLOTHES,
  GLASSES,
  HAIR_COLOURS,
  HEADS,
  POSES,
  SKINS,
  TOPS,
  type Figure,
} from "@/lib/db/schema/figure";
import { isCover, randomFigure } from "../figure";
import { ColourChoices, PictureChoices } from "./figure-choices";
import { PersonFigure } from "./person-figure";

const HEAD_NAMES: Record<Figure["head"], string> = {
  buzz: "Rapado",
  crop: "Corto",
  swept: "Corto de lado",
  curls: "Rizos",
  afro: "Afro",
  bob: "Melena con cerquillo",
  long: "Largo",
  wavy: "Largo con ondas",
  bun: "Moño",
  tail: "Cola",
  braids: "Trenzas",
  beanie: "Gorro",
  hijab: "Hiyab",
};
const HAIR_NAMES: Record<Figure["hair"], string> = {
  black: "negro",
  brown: "castaño",
  copper: "cobrizo",
  blond: "rubio",
  silver: "canas",
  blue: "azul",
};
const SKIN_NAMES: Record<Figure["skin"], string> = {
  light: "clara",
  tan: "trigueña",
  bronze: "bronce",
  brown: "morena",
  deep: "oscura",
};
const CLOTHES_NAMES: Record<Figure["cover"], string> = {
  navy: "azul",
  cream: "crema",
  grey: "gris",
  camel: "camello",
  ink: "negro",
};
const TOP_NAMES: Record<Figure["top"], string> = { sweater: "Chompa", hoodie: "Polera" };
const BOTTOM_NAMES: Record<Figure["bottom"], string> = { trousers: "Pantalón", skirt: "Falda" };
const GLASSES_NAMES: Record<Figure["glasses"], string> = {
  none: "Sin lentes",
  ink: "Negros",
  camel: "Marrones",
};
const POSE_NAMES: Record<Figure["pose"], string> = {
  stand: "De pie",
  wave: "Con un saludo",
  under: "Con un libro bajo el brazo",
  hug: "Con un libro en las manos",
  stack: "Con una pila de libros",
};

const EXTRAS = [
  ["beard", "Barba"],
  ["lashes", "Pestañas"],
  ["earrings", "Aretes"],
] as const;

const labelled = <T extends string>(options: readonly T[], names: Record<T, string>) =>
  options.map((value) => ({ value, label: names[value] }));

interface PartProps {
  figure: Figure;
  onChange: (change: Partial<Figure>) => void;
}

function HeadPart({ figure, onChange }: PartProps) {
  return (
    <>
      <PictureChoices
        label="Pelo"
        value={figure.head}
        options={HEADS}
        names={HEAD_NAMES}
        onChange={(head) => onChange({ head })}
      >
        {(head) => <PersonFigure figure={{ ...figure, head }} className="aspect-square" />}
      </PictureChoices>
      {isCover(figure.head) ? (
        <ColourChoices
          label="Color"
          value={figure.cover}
          options={CLOTHES}
          names={CLOTHES_NAMES}
          onChange={(cover) => onChange({ cover })}
        />
      ) : (
        <ColourChoices
          label="Color"
          set="hair"
          value={figure.hair}
          options={HAIR_COLOURS}
          names={HAIR_NAMES}
          onChange={(hair) => onChange({ hair })}
        />
      )}
    </>
  );
}

function FacePart({ figure, onChange }: PartProps) {
  return (
    <>
      <ColourChoices
        label="Piel"
        set="skin"
        value={figure.skin}
        options={SKINS}
        names={SKIN_NAMES}
        onChange={(skin) => onChange({ skin })}
      />
      <Segmented
        label="Lentes"
        className="justify-self-start"
        value={figure.glasses}
        options={labelled(GLASSES, GLASSES_NAMES)}
        onChange={(glasses) => onChange({ glasses })}
      />
      <div className="flex flex-wrap gap-x-6">
        {EXTRAS.map(([extra, name]) => (
          <label key={extra} className="inline-flex min-h-control items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={figure[extra]}
              onChange={(event) => onChange({ [extra]: event.target.checked })}
            />
            {name}
          </label>
        ))}
      </div>
    </>
  );
}

function ClothesPart({ figure, onChange }: PartProps) {
  return (
    <>
      <Segmented
        label="Arriba"
        className="justify-self-start"
        value={figure.top}
        options={labelled(TOPS, TOP_NAMES)}
        onChange={(top) => onChange({ top })}
      />
      <ColourChoices
        label={TOP_NAMES[figure.top]}
        value={figure.topColour}
        options={CLOTHES}
        names={CLOTHES_NAMES}
        onChange={(topColour) => onChange({ topColour })}
      />
      <Segmented
        label="Abajo"
        className="justify-self-start"
        value={figure.bottom}
        options={labelled(BOTTOMS, BOTTOM_NAMES)}
        onChange={(bottom) => onChange({ bottom })}
      />
      <ColourChoices
        label={BOTTOM_NAMES[figure.bottom]}
        value={figure.bottomColour}
        options={CLOTHES}
        names={CLOTHES_NAMES}
        onChange={(bottomColour) => onChange({ bottomColour })}
      />
    </>
  );
}

function PosePart({ figure, onChange }: PartProps) {
  return (
    <PictureChoices
      label="Pose"
      value={figure.pose}
      options={POSES}
      names={POSE_NAMES}
      onChange={(pose) => onChange({ pose })}
    >
      {(pose) => <PersonFigure figure={{ ...figure, pose }} />}
    </PictureChoices>
  );
}

const PARTS = [
  { value: "head", label: "Pelo", Panel: HeadPart },
  { value: "face", label: "Cara", Panel: FacePart },
  { value: "clothes", label: "Ropa", Panel: ClothesPart },
  { value: "pose", label: "Pose", Panel: PosePart },
] as const;

interface FigureBuilderProps {
  value: Figure;
  onChange: (value: Figure) => void;
}

/** Builds a figure part by part. Every option goes with every other, and none asks for a gender. */
export function FigureBuilder({ value, onChange }: FigureBuilderProps) {
  const [open, setOpen] = useState<(typeof PARTS)[number]["value"]>("head");
  const { Panel } = PARTS.find((part) => part.value === open) ?? PARTS[0];

  return (
    <div className="@container">
      <div className="grid gap-4 @measure:grid-cols-[15rem_minmax(0,1fr)] @measure:gap-6">
        <div className="relative flex items-center rounded-md bg-sunken py-3">
          <PersonFigure figure={value} className="mx-auto w-36" />
          <Button
            type="button"
            className="absolute right-3 bottom-3"
            onClick={() => onChange(randomFigure())}
          >
            <Shuffle aria-hidden />
            Al azar
          </Button>
        </div>
        <div className="grid min-w-0 content-start gap-4">
          <Segmented
            label="Qué cambiar"
            className="justify-self-start"
            value={open}
            options={PARTS}
            onChange={setOpen}
          />
          {/* As tall as the tallest part, so the buttons under it stay in place. */}
          <div className="grid min-h-72 content-start gap-4">
            <Panel figure={value} onChange={(change) => onChange({ ...value, ...change })} />
          </div>
        </div>
      </div>
    </div>
  );
}
