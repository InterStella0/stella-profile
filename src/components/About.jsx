import React from 'react';
import { LuMapPin, LuMail } from 'react-icons/lu';
import { SiGithub, SiDiscord, SiKofi } from 'react-icons/si';
import { useContent } from '../data/ContentContext.jsx';
import SmartImage from './SmartImage';

const socialIcons = { github: SiGithub, discord: SiDiscord, kofi: SiKofi };

export default function About() {
  const { personal } = useContent();
  return (
    <section className="about reveal" id="about">
      <div className="about__inner">
        {/* Left */}
        <div>
          <h2 className="about__heading">
            <span className="about__heading-line"><span>Hello,</span></span>
            <span className="about__heading-line"><span>I'm {personal.name}!</span></span>
          </h2>
          <p className="about__bio">{personal.longBio}</p>
          <div className="about__social-links">
            {personal.socialLinks.map(({ key, href, label }, i) => {
              const Icon = socialIcons[key];
              return (
                <a key={key} href={href} style={{ '--i': i }} className="about__link" target="_blank" rel="noopener noreferrer">
                  <Icon size={14} /> {label}
                </a>
              );
            })}
          </div>
        </div>

        {/* Right – photo + badges + contact */}
        <div className="about__photo-area">
          <div className="about__photo-circle" />
          <div className="about__photo-bg" />
          <SmartImage
            className="about__photo"
            src={personal.photoAbout}
            alt="portrait"
            widths={[320, 640, 960]}
            sizes="280px"
            aspect={280 / 374}
          />
          <span className="about__badge about__badge--dob">{personal.dob}</span>
          <span className="about__badge about__badge--nat">{personal.nationality}</span>

          <div className="about__contact" id="contact">
            <h3>Contact</h3>
            {personal.contact.location && (
              <div className="about__contact-item">
                <LuMapPin size={14} strokeWidth={1.5} /> {personal.contact.location}
              </div>
            )}
            {personal.contact.email && (
              <div className="about__contact-item">
                <LuMail size={14} strokeWidth={1.5} /> {personal.contact.email}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
