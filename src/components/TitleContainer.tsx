import { jobTitle } from "../consts/personalInformations";
import { TitleInterface } from "../interfaces/PersonalInfoInterface";

export const TitleContainer = ({ revealSpeed }: TitleInterface) => (
    <p className="my-title" style={{
        animationDuration: `${jobTitle.length * revealSpeed}ms`,
        animationTimingFunction: `steps(${jobTitle.length})`
    }}>
        {jobTitle}
    </p>
);
