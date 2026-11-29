## Data sources

We use only the four datasets provided by the hackathon, via Our World in Data:

- **Share of population with no formal education** (OECD), latest year 2020
- **Learning-Adjusted Years of School** (World Bank), 2010, 2017, 2018 and 2020
- **Gender gap in secondary enrolment** (UNESCO Institute for Statistics), latest year varies by country
- **Out-of-school children** of primary and secondary age (UNESCO Institute for Statistics), latest year up to 2019

Every number in EduCycle shows the year it comes from.

## Access leak

How many children are not getting into school. Combines the share of people with no formal education and the share of secondary-age children not enrolled in secondary school.

## Learning leak

How much school time does not turn into learning, based on Learning-Adjusted Years of School (LAYS).

## Scores are percentiles

Each score runs from 0 to 100, and higher is worse. A score of 96 means the country is **worse than 96% of the 171 countries we can rank**. It is not a percentage of children.

## Priority Index

The average of the Access and Learning scores.

## Data confidence

High: all four datasets have a value and none is older than 2015. Medium: three datasets. Low: two or fewer.

## Country groups

K-means clustering groups countries with similar Access and Learning scores, so each group can get the kind of help that suits it.

## 2030 forecast

A straight-line trend through out-of-school counts from 2008 onward, with at least three data points. It shows where the current trend leads if nothing changes.

## Kit Planner

Kits are split by each country's Priority Index and number of out-of-school children. Learner-years = kits × lifespan. Single-use kits saved = kits × (lifespan − 1).

## Limitations

- We do not measure spending on textbooks or buildings.
- Retention is not scored: the datasets are snapshots, not records that follow the same children over time.
- Gender is shown as a girls-vs-boys split in secondary enrolment, not as a separate score.
- 37 countries have no Learning score and are not ranked.
- Missing data is shown as missing, never as zero.
