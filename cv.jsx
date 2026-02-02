import PageLayout from "@/components/layouts/PageLayout";
import Head from "@/components/layouts/Head";
import BlankSection from "@/components/sections/BlankSection";
import CVSectionItem from "@/components/CVSectionItem";
import TextContent from "@/components/common/TextContent";
import ProjectList from "../components/ProjectList";

function Sidebar() {
	return (
		<div className="sticky top-0 p-4 bg-gray-100 rounded-lg shadow-md">
			<h2 className="text-xl font-semibold mb-2">Lukas Mateffy</h2>
			<p className="text-gray-700 italic mb-4">
				Software Architect, Developer & Inventor
			</p>

			<section className="mb-4">
				<h3 className="font-medium mb-1">Contact</h3>
				<p>
					Email:{" "}
					<a href="mailto:hello@mateffy.me" className="text-blue-600">
						hello@mateffy.me
					</a>
				</p>
				<p>
					GitHub:{" "}
					<a
						href="https://github.com/capevace"
						className="text-blue-600"
					>
						github.com/capevace
					</a>
				</p>
				<p>
					Twitter:{" "}
					<a
						href="https://twitter.com/capevace"
						className="text-blue-600"
					>
						twitter.com/capevace
					</a>
				</p>
			</section>

			<section className="mb-4">
				<h3 className="font-medium mb-1">Skills</h3>
				<ul className="list-disc list-inside">
					<li>React</li>
					<li>Next.js</li>
					<li>Laravel</li>
					<li>PHP</li>
					<li>JavaScript</li>
				</ul>
			</section>
		</div>
	);
}

function SkillBar({ skill, percentage }) {
	return (
		<div className="mb-2">
			<p className="text-sm font-medium">{skill}</p>
			<div className="w-full bg-gray-200 rounded-full h-2.5">
				<div
					className="bg-blue-600 h-2.5 rounded-full"
					style={{ width: `${percentage}%` }}
				></div>
			</div>
		</div>
	);
}

export default function CV() {
	return (
		<PageLayout
			meta={{
				title: "CV",
				subtitle: "My Curriculum Vitae",
				color: "blue",
			}}
		>
			<Head title="CV" />
			<BlankSection contentClassName="max-w-5xl mx-auto py-8">
				<div className="grid md:grid-cols-3 gap-10 md:gap-20">
					<div className="">
						<Sidebar />
					</div>
					<div className="md:col-span-2">
						<section className="mb-8">
							<h2 className="font-semibold text-2xl mb-5">
								Experience
							</h2>
							<div className="flex flex-col gap-5">
								<CVSectionItem
									title="Chief Technology Officer & Founding Engineer"
									date="3+ years | 2022 - Present"
									subtitle="immocore GmbH"
								>
									Leading the technology vision and strategy
									for a real estate tech company. Overseeing
									software architecture, development, and
									implementation of innovative solutions.
									<ProjectList>
<li>
                                            <a href="https://immocore.com">
                                                immocore.com
                                            </a>
                                        </li>
                                    </ProjectList>
                                </CVSectionItem>
                                <CVSectionItem
                                    title="Software Engineer & Webmaster"
                                    date="2 years | 2021 - 2023"
                                    subtitle="AStA University Lüneburg"
								>
									Developed and maintained web applications
									using React, Node.js, and various other
									technologies. Collaborated with
									cross-functional teams to deliver
									high-quality software solutions.
									<ProjectList>
										<li>
											<a href="https://github.com/AStA-Luneburg/asta-ticket-refund">
												Developed a 9-Euro Ticket Refund
												Platform for over 9.000 students
											</a>
										</li>
										<li>
											<a href="https://github.com/AStA-Luneburg/asta-ticket-refund">
												Bettenbörse
											</a>
										</li>
									</ProjectList>
								</CVSectionItem>
								<CVSectionItem
									title="Software Engineer & Web Developer"
									date="12 years | 2013 - Present"
									subtitle="Freelancing & Open Source"
								>
									Developed and maintained web applications
									using React, Node.js, and various other
									technologies. Collaborated with
									cross-functional teams to deliver
									high-quality software solutions.
									<ProjectList>
<li>
                                            <a href="https://immocore.com">
                                                immocore.com
                                            </a>
                                        </li>
                                        <li>
                                            <a href="https://immocore.com">
                                                WordPress License Server
                                            </a>
                                        </li>
                                        <li>
                                            <a href="https://immocore.com">
                                                WP Printer Integration
                                            </a>
                                        </li>
                                        <li>
                                            <a href="https://immocore.com">
                                                Many WordPress Websites
                                            </a>
                                        </li>
									</ProjectList>
								</CVSectionItem>
							</div>
						</section>

						<section className="mb-8">
							<h2 className="font-semibold text-2xl mb-5">
								Formal Education
							</h2>
							<div className="flex flex-col gap-5">
								<CVSectionItem
									title="B.Sc. Business Information Systems"
									date="2019 - 2025"
									subtitle="Leuphana University Lüneburg"
								>
									Completed a Bachelor's degree in Computer
									Science, with a focus on web development and
									software engineering.
									<ProjectList>
										<li>
											<a href="https://github.com/AStA-Luneburg/asta-ticket-refund">
												Semi-Autonomous UR5e Robot Arm
												for Beer Opening
											</a>
										</li>
										<li>
											<a href="https://github.com/AStA-Luneburg/asta-ticket-refund">
												Data Wizard: Automated Data
												Processing
											</a>
										</li>
									</ProjectList>
								</CVSectionItem>
								<CVSectionItem
									title="Abitur / Higher Education Diploma"
									date="2009 - 2017"
									subtitle="Gymnasium Johanneum zu Lübeck"
								>
									Completed a Bachelor's degree in Computer
									Science, with a focus on web development and
									software engineering.
									<ProjectList>
										<li>
											<a href="https://github.com/capevace/technik-inventar">
												Laravel-based inventory
												management app for the school's
												AV-Technicians
											</a>
										</li>
									</ProjectList>
								</CVSectionItem>
							</div>
						</section>
					</div>
				</div>
				<section className="mt-8">
					<h2 className="font-semibold text-2xl mb-4">Skills</h2>
					<SkillBar skill="React" percentage={85} />
					<SkillBar skill="Next.js" percentage={75} />
					<SkillBar skill="Laravel" percentage={90} />
					<SkillBar skill="PHP" percentage={80} />
					<SkillBar skill="JavaScript" percentage={85} />
				</section>
			</BlankSection>
		</PageLayout>
	);
}
