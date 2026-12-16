

import {CareerInfoInterface} from "../interfaces/CareerInfoInterface";



export const CareerNode = (careerInfo: CareerInfoInterface & { delay: number }) => {
    return <div className="career-node" style={{ animationDelay: `${careerInfo.delay}ms` }}>
        <div className="node-text">
                <div style={{float:'left'}}>
                    <img className="node-image" src={careerInfo.info.LogoUrl} alt="Company Icon"></img>
                </div>
                <div style={{marginLeft:'25vw'}}>
                    <p className="company-text">{careerInfo.info.Company}</p>
                    <p className="title-text">{careerInfo.info.Title}</p>
                    <p className="date-text">{`${careerInfo.info.StartDate}-${careerInfo.info.EndDate}`}</p>
                </div>

        </div>
        <div>
            <p className="company-detail">{careerInfo.info.JobDescription}</p>
        </div>
    </div>
}
