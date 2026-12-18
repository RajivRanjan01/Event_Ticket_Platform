import { art } from "@/domain/domain";
export default function Artwork({ name }: { name: string }) {
  return <div className={"art " + art(name)} aria-hidden="true" />;
}
