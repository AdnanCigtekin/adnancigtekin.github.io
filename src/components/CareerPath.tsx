import { useEffect, useRef, useState } from "react";
import { CareerNode } from "./CareerNode";
import { careerInformation } from "../consts/careerInformation";

export const CareerPath = () => {
    const section = useRef<HTMLElement>(null);
    const [entered, setEntered] = useState(() => typeof IntersectionObserver === "undefined");

    useEffect(() => {
        if (typeof IntersectionObserver === "undefined") return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setEntered(true);
                observer.disconnect();
            }
        }, { rootMargin: "0px 0px -1px 0px" });
        observer.observe(section.current);
        return () => observer.disconnect();
    }, []);

    return (
        <section id="career-path" aria-label="Work experience" className={entered ? "career-path-entered" : "career-path-waiting"} ref={section}>
            {careerInformation.map((job, index) => (
                <CareerNode key={`${job.Company}-${job.StartDate}`} info={job} delay={index * 500} />
            ))}
        </section>
    );
};
