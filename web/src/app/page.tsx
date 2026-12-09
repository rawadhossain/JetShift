import { FindingOne } from "@/components/beats/FindingOne";
import { FindingTwo } from "@/components/beats/FindingTwo";
import { Hero } from "@/components/beats/Hero";
import { Matched } from "@/components/beats/Matched";
import { Meaning } from "@/components/beats/Meaning";
import { Method } from "@/components/beats/Method";
import { Problem } from "@/components/beats/Problem";
import { Question } from "@/components/beats/Question";
import { Trust } from "@/components/beats/Trust";

export default function Home() {
  return (
    <>
      <Hero />
      <Problem />
      <Question />
      <Method />
      <Trust />
      <div id="findings">
        <FindingOne />
        <FindingTwo />
        <Matched />
      </div>
      <Meaning />
    </>
  );
}
