// Prints the id of every system talent and flaw, for check-trait-texts.mjs. Read only.
db.getSiblingDB('rmu-core').getCollection('traits').find({ entitySource: 'system' }, { _id: 1 }).forEach((trait) => print(`TRAIT ${trait._id}`));
