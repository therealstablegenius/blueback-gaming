// Additional public directory subjects. Each row supplies paired concepts, then two applied tasks.
const modules = {
'CORE-110':[
'Deadline|last time to complete an action;Effective date|day a rule starts;Exception|case where a general instruction differs;Condition|requirement that triggers an action;Audience|people expected to use the message;Purpose|reason the message was written;Attachment|file sent with a message;Subject line|short heading summarizing an email;Revision date|when a document last changed;Procedure|ordered list of actions;Warning|notice of a potential hazard;Confirmation|reply acknowledging receipt',
'remain|A work notice gives staff A minutes. Reading takes B and setup takes C. What time remains for the task?|minutes',
'groups|A supervisor must brief A employees in groups of up to B. How many briefings are needed?|briefings'],
'CORE-120':[
'Numerator|top part of a fraction;Denominator|bottom part of a fraction;Ratio|comparison using division;Unit rate|amount for one unit;Percent|quantity per hundred;Estimate|approximate result;Remainder|amount left after whole groups are taken;Difference|result of subtraction;Product|result of multiplication;Sum|result of addition;Quotient|result of division;Place value|worth determined by a digit’s position',
'cost|A shopper buys C packs at $A each and a separate $B item. What is the total before tax?|$',
'groups|A project needs A tiles. Boxes hold B tiles. What is the smallest number of boxes to buy?|boxes'],
'CORE-130':[
'Subject|what a sentence is about;Verb|word expressing action or state;Active voice|sentence structure where the subject performs the action;Passive voice|structure where the subject receives the action;Request|statement asking for an action;Audience|intended readers;Tone|attitude conveyed by word choice;Plain language|wording that readers can readily understand;Jargon|specialized language unfamiliar to many readers;Transition|phrase linking two ideas;Redundancy|needless repetition;Proofreading|last check for errors before sending',
'drop|An announcement originally contained A words. The edited draft contains B. How many words were removed?|words',
'rate|In a message test, A of B readers identify the requested action. Calculate the share who understood it.|%'],
'CORE-140':[
'Cell|intersection of one row and column;Row|horizontal line of cells;Column|vertical line of cells;Range|group of selected cells;Formula|expression that calculates a result;Filter|shows only rows meeting a condition;Sort|arranges records in a chosen order;Header|label naming a column;Worksheet|single tab containing a grid;Workbook|file containing worksheets;Backup|separate copy for recovery;Extension|filename ending indicating a format',
'gap|A spreadsheet has A data rows in each of B equal tabs. How many data rows are there in all?|rows',
'balance|A folder contains A files. B are images and C are spreadsheets. How many are other file types?|files'],
'CORE-150':[
'Primary source|firsthand evidence;Secondary source|analysis of original records;Citation|reference identifying a source;Sample|subset selected for study;Population|whole group of interest;Bias|systematic distortion;Claim|proposition being tested;Evidence|information supporting a conclusion;Limitation|boundary on what a result shows;Replication|independent repetition of a study;Confounder|outside factor associated with both variables;Peer review|evaluation by others with relevant expertise',
'rate|A survey receives A responses from B invited residents. What is the response rate?|%',
'change|Recognition of a source rises from A% to B%. How many percentage points were gained?|points'],
'CORE-160':[
'Scope|boundaries of project work;Milestone|checkpoint marking significant progress;Dependency|work that relies on another task;Deliverable|agreed work product;Critical path|longest chain of dependent tasks determining duration;Owner|person accountable for a task;Stakeholder|person affected by the outcome;Risk|uncertain event affecting objectives;Issue|known problem that already exists;Buffer|time set aside for uncertainty;Retrospective|discussion of lessons after a work cycle;Handoff|transfer of responsibility between team members',
'total|Three dependent project stages take A, B and C hours. Without overlap, what is the total duration?|hours',
'remain|A project has A budgeted hours. Design uses B and review uses C. How many hours remain?|hours'],
'CORE-170':[
'Portfolio|curated set of work examples;Resume|summary of skills and experience;Reference|person who can speak about past performance;Job description|summary of duties and expectations;Behavioral question|request for a past example;Situation|background of a work example;Task|responsibility in the example;Action|what the candidate personally did;Result|outcome of the example;Mock interview|practice conversation before a real interview;Follow-up|message after an interview;Work sample|individual example demonstrating a skill',
'rate|A portfolio audit finds A of B projects include outcome evidence. Find the documented share.|%',
'remain|A practice interview allows A minutes. Introductions take B and questions take C. How much time remains for feedback?|minutes'],
'CDL-210':[
'Preventive maintenance|planned work before failure;Corrective maintenance|repair of an existing fault;Downtime|time equipment is unavailable;Utilization|share of capacity actually used;Odometer|instrument recording distance traveled;Work order|record authorizing and tracking a maintenance job;Backlog|work waiting to be completed;Service interval|planned distance or time between services;Defect report|record of an observed equipment problem;Spare ratio|reserve vehicle count relative to scheduled needs;Availability|share of time equipment is ready;Trend|pattern over a series of observations',
'rate|A fleet operates for A out of B available truck-hours. Find utilization.|%',
'gap|A depot schedules A trucks for B hours each. Find the total scheduled truck-hours.|truck-hours'],
'CDL-310':[
'Node|stop or facility in a network;Edge|connection between two nodes;Origin|starting point of a shipment;Destination|final delivery location;Constraint|condition limiting feasible choices;Objective|quantity to minimize or maximize;Hub|central transfer point;Direct route|path with no intermediate stop;Detour|extra movement around an obstruction;Deadhead|empty truck movement;Bottleneck|point limiting throughput;Feasible solution|plan meeting every stated condition',
'total|A route connects three consecutive legs of A, B and C miles. What is the path length?|miles',
'drop|A revised route reduces the original A miles to B miles. What distance is saved?|miles'],
'CAP-110':[
'Gauge|instrument measuring water level;Datum|reference level for reported heights;Stage|water surface elevation relative to a gauge reference;Discharge|volume of water passing a point per unit time;Velocity|speed with direction;Tributary|stream flowing into another river;Watershed|land area draining to a common outlet;Floodplain|land beside a river subject to inundation;Tidal range|difference between high and low levels;Crest|highest stage during a rise;Trend|overall direction of a data series;Forecast|estimate of future conditions',
'tide|Two gauge readings are A and B meters on the same datum. How much higher is the first?|m',
'mean|Three river sensor samples are A, B and C centimeters. Find the average.|cm'],
'CAP-210':[
'Berth|assigned position for a vessel at a dock;Queue|vessels awaiting service;Arrival rate|vessels reaching a facility per unit time;Service rate|vessels a station can process per unit time;Waiting time|interval before service begins;Dwell time|entire time spent at the facility;Capacity|greatest output possible under stated conditions;Utilization|fraction of available service capacity used;Bottleneck|operation constraining throughput;First in first out|serving arrivals in their original order;Turnaround|elapsed time from arrival to departure;Backlog|unfinished work carried into a new period',
'riders|A port has A vessels waiting. B begin service and C new vessels join. How many are waiting now?|vessels',
'gap|Each of B successive barges uses the only berth for A minutes. With no gaps, find the total time.|minutes'],
'CAP-220':[
'Logbook|chronological account of shipboard events;Manifest|record of people or cargo carried;Archive|collection of preserved records;Provenance|history of where a record came from;Transcription|written copy of an original entry;Timestamp|recorded date and time of an event;Time zone|regional basis for interpreting clock readings;Corroboration|support from a separate source;Discrepancy|difference between records;Primary record|document made by a participant at the time;Index|guide to finding entries;Annotation|added explanatory note',
'drop|Two departure reports use minutes after noon. The later shows A and the earlier B. How many minutes separate them?|minutes',
'rate|A historian can verify A of B entries in a second source. What share is corroborated?|%'],
'CAP-410':[
'Accessible route|continuous path designed for users with different mobility needs;Wayfinding|information helping visitors navigate;Boarding point|place where visitors enter a vessel;Headway|time between successive departures;Peak demand|highest requested volume in an interval;Capacity|maximum visitors served in a period;Waitlist|record of requests beyond available places;Transfer|change between services;Barrier|obstacle limiting participation;Outreach|effort to reach potential users;Feedback|comments from service users;Pilot program|limited trial before broader use',
'groups|A waterfront tour has A visitors. Each departure accommodates B. Find the minimum departures.|departures',
'rate|A visitor survey has B responses. A prefer morning tours. Calculate the percentage preferring mornings.|%'],
'PIL-110':[
'Forecast|prediction of future conditions;Observation|measurement at a particular time;Visibility|distance over which objects can be seen;Ceiling|height of the lowest broken or overcast layer or vertical visibility into an obscuration;Dew point|temperature at which cooled air becomes saturated at constant pressure;Wind direction|direction from which wind blows;Gust|brief increase in wind speed;Crosswind|wind component perpendicular to a path;Headwind|wind component opposing motion;Tailwind|wind component aiding motion;Trend|overall pattern of change;Forecast error|difference between predicted and observed values',
'drop|A weather exercise predicted A knots and measured B knots. By how many knots was the forecast high?|knots',
'mean|Three reported wind speeds are A, B and C knots. Compute the mean speed.|knots'],
'PIL-210':[
'Tension|pulling load that stretches a member;Compression|pushing load that shortens a member;Shear|loading tending to slide adjacent layers;Torsion|twisting of a member;Bending|curvature under load;Deflection|movement away from the original position;Stiffness|resistance to deformation;Stress|internal force per unit area;Strain|change in length divided by original length;Elastic response|deformation recovered when load is removed;Permanent set|deformation remaining after unloading;Load path|route by which force travels through a structure',
'gap|A fictional linear model predicts A newtons per millimeter over B millimeters of deflection. What force is predicted?|N',
'drop|A model beam deflected A mm before reinforcement and B mm after. Find the decrease.|mm'],
'PIL-320':[
'Throughput|aircraft processed per time period;Gate occupancy|share of gates currently in use;Tally|count of observed events;Taxi time|time an aircraft spends moving on the ground outside its takeoff or landing roll;Turn time|interval between a flight arriving at a gate and departing;Arrival queue|aircraft waiting for an arrival resource;Capacity|maximum modeled processing rate;Delay|time beyond the scheduled point;Peak hour|hour with greatest demand;Diversion|flight changing to another destination;Utilization|fraction of a resource’s available time in use;Bottleneck|stage that limits the system output',
'riders|An airport queue starts with A aircraft. B leave the queue and C join. How many remain?|aircraft',
'rate|An airport has B boarding gates. A are occupied. Find the occupancy percentage.|%'],
'PIL-410':[
'Baseline|performance before an intervention;Control condition|comparison setting without the change;Randomization|using chance to assign trials;Trial|single recorded run;Outcome|measured result;Simulator fidelity|degree to which a model represents the intended environment;Learning effect|improvement from previous exposure;Order effect|change due to sequence of conditions;Confounder|outside factor that distorts a comparison;Repeatability|agreement when the same setup is repeated;Transfer test|check of skill in a different setting;Debrief|structured discussion after a trial',
'change|A simulator group improves from A% to B% on independent checks. Find the gain in percentage points.|points',
'mean|Three simulated approach trials score A, B and C points. Calculate the average.|points'],
'BRK-110':[
'Reservation price|least favorable deal a party will accept;Opening offer|first proposed terms;Counteroffer|revised terms offered in reply;Bargaining range|overlap between acceptable terms;Alternative|option available if agreement fails;Concession|movement toward another party’s terms;Service level|agreed standard of performance;Exception|event outside normal handling;Escalation|referring a problem to another level of authority;Trade-off|giving up one benefit to gain another;Scope|extent of services promised;Confirmation|record of the terms accepted',
'profit|An exercise sets a buyer ceiling of $A and a carrier minimum of $B. What is the width of the possible agreement range?|$',
'cost|A service offer has C scheduled visits at $A per visit plus one $B booking fee. Calculate the offer.|$'],
'BRK-210':[
'Time series|observations ordered by date;Trend|sustained direction of change;Seasonality|pattern repeating at fixed calendar intervals;Moving average|mean over a rolling window of recent observations;Forecast horizon|period into the future being predicted;Actual demand|quantity requested in the observed period;Absolute error|size of a miss regardless of sign;Bias|consistent tendency to overpredict or underpredict;Outlier|observation far from the others;Holdout data|observations saved for testing a prediction;Baseline forecast|simple prediction used for comparison;Lag|number of periods separating observations',
'mean|Weekly orders were A, B and C. Find the latest three-week moving average.|orders',
'drop|A freight forecast predicted A loads. Customers requested B. Find absolute forecast error.|loads'],
'BRK-220':[
'Claim|request for compensation over cargo loss or damage;Shortage|fewer goods received than expected;Overage|more goods received than listed;Concealed damage|damage discovered after unpacking;Delivery receipt|record documenting handover at destination;Inspection report|written findings from examining goods;Chain of custody|sequence of people responsible for evidence;Photograph|visual record of condition;Invoice|itemized record of the amount charged;Salvage value|remaining recoverable value of damaged goods;Timeline|events arranged by occurrence;Discrepancy|mismatch between two records',
'drop|A pickup receipt lists A cartons and delivery shows B. Calculate the shortage.|cartons',
'rate|A claims file has photos for A of B items. What percentage is documented with photos?|%'],
'BRK-310':[
'Primary key|unique identifier for a record;Foreign key|field referring to a record in another table;Record|one row describing an entity;Field|single attribute stored in a column;Join|combining related records across tables;Filter|selecting only rows meeting a condition;Aggregate|summary over a group of records;Duplicate|repeated copy of the same entry;Null|marker for an absent value;Validation|checking input against defined rules;Schema|definition of fields and relationships;Export|copying data to an external format',
'cost|An order has C units at $A each and a separate line worth $B. What is the order total?|$',
'balance|An import contains A rows. B are duplicate rows and C others fail validation. How many are accepted?|rows'],
'BRK-410':[
'Inventory|stock on hand;Demand|quantity requested;Shortfall|unfilled part of a request;Allocation|assignment of limited stock across sites;Lead time|period between request and receipt;Distribution point|place where users collect supplies;Coverage|share of eligible demand served;Equity|consideration of differences in needs and barriers;Safety stock|buffer held against uncertainty;Replenishment|restoring used inventory;Last mile|final leg to the recipient;Feedback loop|using results to revise the next plan',
'rate|A community project has A kits for B requests. What percentage can be met with one kit per request?|%',
'groups|A delivery has A food boxes. Each cart holds at most B. How many trips are required?|trips'],
'YTH-310':[
'Prototype|first working model;Constraint|limit a design must respect;Criterion|feature used to judge success;Iteration|one cycle of improving a design;Variable|factor that can change;Control|comparison setup;Measurement|number recorded with a unit;Trial|one test of a model;Prediction|what you think will happen;Observation|what you actually notice;Failure point|where a model first stops working;Redesign|change made after a test',
'drop|A folded bridge holds A counters and a flat bridge holds B. How many more does the folded bridge hold?|counters',
'mean|Three bridge tests hold A, B and C counters. Find the mean.|counters'],
'YTH-320':[
'Headline|title at the top of a story;Byline|line identifying the writer;Caption|words explaining a photograph;Quote|exact words of a speaker;Fact|statement that can be checked;Opinion|personal judgment;Source|where the information came from;Context|background needed to interpret a claim;Interview|conversation used to gather information;Correction|notice fixing an error;Audience|people the story is meant for;Verification|checking a claim against evidence',
'drop|A local fair drew A visitors this year and B last year. What is the increase?|visitors',
'rate|A student verifies A of B claims before publication. What percent has been checked?|%'],
'YTH-330':[
'Captions|synchronized text for speech and meaningful sounds;Transcript|written version of audio content;Alternative text|text conveying an image’s purpose;Audio description|spoken description of important visual details;Contrast|difference in brightness between text and background;Keyboard navigation|moving through controls without a mouse;Focus indicator|visible marker showing the active control;Heading|label introducing a section;Plain language|wording the intended reader readily understands;Accessible name|programmatic label identifying a control;Reading order|sequence in which content is encountered;User testing|observing people trying a design',
'drop|A lesson has A diagrams. B have an accessible explanation. How many still need one?|diagrams',
'rate|A design team verifies keyboard access on A of B tasks. Find the verified share.|%'],
'YTH-340':[
'Prompt|cue inviting a learner to respond;Hint|partial clue offered when stuck;Worked example|completed problem with reasoning shown;Guided practice|learner tries with tutor support;Independent practice|learner tries without assistance;Wait time|pause allowing the learner to think;Misconception|incorrect idea behind a pattern of errors;Feedback|information that helps improve an attempt;Transfer|applying the idea to a new situation;Reflection|looking back at how learning happened;Learning goal|what the learner aims to understand;Exit ticket|short check at the end of a session',
'change|Independent success rises from A% to B%. How many percentage points did the learner gain?|points',
'remain|A tutoring session lasts A minutes. B go to modeling and C to guided work. How many remain for independent work?|minutes'],
'YTH-350':[
'Enrollment|number who sign up;Attendance|number present at a session;Retention|share of starters who continue;Outcome|change in participants after a program;Output|service or activity delivered;Survey|structured questions for participants;Response rate|share of invited people who reply;Baseline|measurement taken before the program;Follow-up|later check on what changed;Barrier|obstacle to participation;Indicator|observable measure of progress;Recommendation|proposed action based on findings',
'rate|A youth program starts with B students and A return. Find the retention percentage.|%',
'drop|A project had A registered students and B attending. How many were absent?|students'],
'YTH-410':[
'Pitch|short presentation of an idea;Prototype|early working version;Budget|plan for spending;Milestone|checkpoint in the project;Sponsor|person or group supporting a project;Stakeholder|anyone affected by the project;Constraint|restriction on the design;Trial|one attempt to test the solution;Result|outcome observed during a test;Evidence|information supporting a claim;Limitation|boundary on the conclusions;Revision|improvement made after feedback',
'remain|An event lasts A minutes. Breaks take B and C minutes. How much time is available for demonstrations?|minutes',
'cost|A showcase needs C kits at $A per kit plus a $B room fee. What is the total cost?|$'],
'XCR-101':[
'Variable|symbol representing a quantity that can vary;Constant|fixed value;Coefficient|number multiplying a variable;Expression|mathematical phrase without an equality assertion;Equation|statement that two expressions are equal;Solution|value that makes the equation true;Sum|result of addition;Product|result of multiplication;Difference|result of subtraction;Quotient|result of division;Exponent|notation indicating repeated multiplication for positive integers;Inverse operation|operation that undoes another',
'cost|Evaluate A × x + B when x = C.|units',
'gap|A rectangle has width B and length A in grid units. Find its area.|square units'],
'XCR-201':[
'Distribution|multiplying every term inside parentheses by the outer factor;Factoring|rewriting a sum as a product;Substitution|replacing a symbol with a value or expression;Equivalent expressions|expressions equal for all allowed inputs;Like terms|terms with the same variables and exponents;Inverse operation|step that reverses a mathematical operation;Counterexample|one case disproving a general claim;Verification|testing a proposed answer in the original equation;Sign error|mistake involving a positive or negative sign;Estimate|rough value used to judge plausibility;Identity|equation true for every allowed input;Reflection|examining why a solution strategy worked',
'drop|A student solves x + B = A. Which value survives substitution into the original equation?|units',
'gap|A check replaces x with B in the expression A × x. Which value should the two methods produce?|units'],
'XCR-301':[
'Input|data received for processing;Output|result returned after processing;Rule|condition paired with a consequence;Invariant|requirement that must remain true;Precondition|requirement before an action may start;Postcondition|requirement after an action finishes;State|stored information describing the current situation;Transition|move from one state to another;Exception|case requiring special handling;Audit trail|history of actions and decisions;Test case|specific input paired with an expected result;Boundary value|input at the edge of an allowed range',
'balance|A rule processes A records. B fail orientation and C others lack a free seat. How many meet both requirements?|records',
'rate|An independent replay reproduces A of B rule decisions. What percent match?|%'],
'XCR-401':[
'Calibration|agreement between confidence and actual success;Overconfidence|confidence higher than observed accuracy;Underconfidence|confidence below observed accuracy;Prediction|expected outcome recorded in advance;Reflection|examining the reasoning behind an outcome;Transfer|use of a strategy in a new setting;Bias|systematic tendency toward a particular error;Counterexample|case showing a universal claim is false;Revision|change made in light of feedback;Uncertainty|degree of doubt about an outcome;Error log|record of mistakes and their causes;Learning strategy|method selected to improve understanding',
'change|Recorded confidence is A% and actual accuracy is B%. Find the amount of underconfidence in percentage points.|points',
'rate|A learner marked B predictions as certain and got A right. What percent of these high-confidence responses were correct?|%']
};
export const extraConcepts=Object.fromEntries(Object.entries(modules).map(([id,[text]])=>[id,text.split(';')]));
export const extraProblems=Object.fromEntries(Object.entries(modules).map(([id,[,...tasks]])=>[id,tasks]));
