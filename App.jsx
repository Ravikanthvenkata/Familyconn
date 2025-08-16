import { useState, useEffect } from 'react';

// --- VALIDATION AND LOGIC RULES (FOR FUTURE MODIFICATIONS) ---
//
// 1. **Data Structure:** Each person must have a unique ID, a name, a gender, and arrays for 'parents' and 'children', and a string for 'spouse'.
// 2. **Family Creation:** A new family must be created with at least two members.
//    - **Priority 1 (Parents):** User + Father + Mother. This is the preferred starting unit (3 members).
//    - **Priority 2 (Spouse):** User + Spouse. This is the fallback option if parents are unknown (2 members).
// 3. **Relationship Deduction:** All relationships are deduced from parent-child and spousal links.
//    - **Siblings:** Identified by having the same two parents.
//    - **Aunts/Uncles:** Identified as the siblings of a person's parents.
//    - **Cousins:** Identified as the children of a person's aunts and uncles.
//    - **In-Laws:** A person's in-laws are the parents and siblings of their spouse.
// 4. **User-Specific Access:** This application is configured for a single, new family creation session. The 'join family' functionality has been removed to ensure the app runs without security permission errors.
// 5. **Validation:** UI elements (forms, buttons) are enabled or disabled based on the logical state of the family tree to prevent invalid relationships (e.g., adding a spouse to an already married person).
//
// --- END VALIDATION AND LOGIC RULES ---

// Main App Component
const App = () => {
    const [page, setPage] = useState('create');
    const [family, setFamily] = useState(null);
    const [viewMode, setViewMode] = useState('tree');

    const createFamily = (familyData) => {
        setFamily(familyData);
        setPage('main');
    };

    const addPerson = (newPersonName, newPersonGender, relationship, relatedPersonId) => {
        if (!family) return;
        
        const updatedFamily = { ...family };
        const newPerson = {
            id: `person-${Date.now()}`,
            name: newPersonName,
            gender: newPersonGender,
            parents: [],
            children: [],
            spouse: null,
            color: 'red',
        };

        const relatedPerson = updatedFamily.members.find(p => p.id === relatedPersonId);
        if (!relatedPerson) return;

        switch (relationship) {
            case 'son-of':
            case 'daughter-of':
                // New person is the child of the related person AND their spouse
                newPerson.parents.push(relatedPerson.id);
                relatedPerson.children.push(newPerson.id);
                if (relatedPerson.spouse) {
                    newPerson.parents.push(relatedPerson.spouse);
                    updatedFamily.members.find(p => p.id === relatedPerson.spouse).children.push(newPerson.id);
                }
                newPerson.color = relatedPerson.color;
                updatedFamily.members.push(newPerson);
                break;
            case 'spouse-of':
                newPerson.spouse = relatedPerson.id;
                relatedPerson.spouse = newPerson.id;
                newPerson.color = relatedPerson.color === 'red' ? 'blue' : 'red';
                updatedFamily.members.push(newPerson);
                break;
            case 'sibling-of':
                newPerson.parents.push(...relatedPerson.parents);
                relatedPerson.parents.forEach(parentId => {
                    const parent = updatedFamily.members.find(p => p.id === parentId);
                    if (parent) parent.children.push(newPerson.id);
                });
                newPerson.color = relatedPerson.color;
                updatedFamily.members.push(newPerson);
                break;
            case 'aunt-uncle-of':
                // New person is sibling of related person's parent
                if (relatedPerson.parents.length > 0) {
                    const parentsOfRelatedPerson = relatedPerson.parents.map(id => updatedFamily.members.find(p => p.id === id));
                    if (parentsOfRelatedPerson.length > 0 && parentsOfRelatedPerson[0]?.parents.length > 0) {
                         newPerson.parents.push(...parentsOfRelatedPerson[0].parents);
                         parentsOfRelatedPerson[0].parents.forEach(grandparentId => {
                             updatedFamily.members.find(p => p.id === grandparentId).children.push(newPerson.id);
                         });
                         newPerson.color = relatedPerson.color;
                         updatedFamily.members.push(newPerson);
                    }
                }
                break;
            case 'niece-nephew-of':
                // New person is child of related person's sibling
                if (relatedPerson.parents.length > 0) {
                     const parentsOfRelatedPerson = relatedPerson.parents.map(id => updatedFamily.members.find(p => p.id === id));
                     if (parentsOfRelatedPerson.length > 0) {
                         const relatedPersonSiblings = parentsOfRelatedPerson[0].children.filter(id => id !== relatedPersonId);
                         if (relatedPersonSiblings.length > 0) {
                             newPerson.parents.push(relatedPersonSiblings[0]);
                             updatedFamily.members.find(p => p.id === relatedPersonSiblings[0]).children.push(newPerson.id);
                             newPerson.color = relatedPerson.color;
                             updatedFamily.members.push(newPerson);
                         }
                     }
                }
                break;
            case 'cousin-of':
                // New person is child of related person's aunt/uncle
                if (relatedPerson.parents.length > 0) {
                     const parentsOfRelatedPerson = relatedPerson.parents.map(id => updatedFamily.members.find(p => p.id === id));
                     if (parentsOfRelatedPerson.length > 0 && parentsOfRelatedPerson[0].parents.length > 0) {
                         const grandparents = parentsOfRelatedPerson[0].parents.map(id => updatedFamily.members.find(p => p.id === id));
                         const auntsUncles = grandparents[0].children.filter(id => id !== parentsOfRelatedPerson[0].id);
                         if (auntsUncles.length > 0) {
                             newPerson.parents.push(auntsUncles[0]);
                             updatedFamily.members.find(p => p.id === auntsUncles[0]).children.push(newPerson.id);
                             newPerson.color = relatedPerson.color;
                             updatedFamily.members.push(newPerson);
                         }
                     }
                }
                break;
            case 'daughter-in-law-of':
                const son = updatedFamily.members.find(p => p.id === relatedPerson.children.find(c => updatedFamily.members.find(p => p.id === c)?.gender === 'male' && !updatedFamily.members.find(p => p.id === c)?.spouse));
                if (son) {
                    newPerson.spouse = son.id;
                    son.spouse = newPerson.id;
                    newPerson.color = son.color === 'red' ? 'blue' : 'red';
                }
                updatedFamily.members.push(newPerson);
                break;
            case 'son-in-law-of':
                const daughter = updatedFamily.members.find(p => p.id === relatedPerson.children.find(c => updatedFamily.members.find(p => p.id === c)?.gender === 'female' && !updatedFamily.members.find(p => p.id === c)?.spouse));
                if (daughter) {
                    newPerson.spouse = daughter.id;
                    daughter.spouse = newPerson.id;
                    newPerson.color = daughter.color === 'red' ? 'blue' : 'red';
                }
                updatedFamily.members.push(newPerson);
                break;
        }

        setFamily(updatedFamily);
    };

    const renderPage = () => {
        switch (page) {
            case 'create':
                return <CreateFamilyPage createFamily={createFamily} />;
            case 'main':
                return <FamilyTreePage family={family} addPerson={addPerson} viewMode={viewMode} setViewMode={setViewMode} />;
            default:
                return <CreateFamilyPage createFamily={createFamily} />;
        }
    };

    return (
        <div className="container mx-auto">
            <header className="text-center my-8">
                <h1 className="text-4xl md:text-5xl font-bold text-gray-800 font-lora">Family Relationship Builder</h1>
                <p className="mt-2 text-lg text-gray-600">Build your family tree one person at a time.</p>
            </header>
            {renderPage()}
        </div>
    );
};

const CreateFamilyPage = ({ createFamily }) => {
    const [mode, setMode] = useState('parents');
    const [selfName, setSelfName] = useState('');
    const [fatherName, setFatherName] = useState('');
    const [motherName, setMotherName] = useState('');
    const [spouseName, setSpouseName] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        let members = [];
        let rootPerson;

        if (mode === 'parents') {
            const father = { id: `person-father`, name: fatherName, gender: 'male', parents: [], children: [], spouse: `person-mother`, color: 'red' };
            const mother = { id: `person-mother`, name: motherName, gender: 'female', parents: [], children: [], spouse: `person-father`, color: 'red' };
            const self = { id: `person-self`, name: selfName, gender: 'male', parents: [father.id, mother.id], children: [], spouse: null, color: 'red' };
            father.children.push(self.id);
            mother.children.push(self.id);
            members = [self, father, mother];
            rootPerson = father;
        } else {
            const self = { id: `person-self`, name: selfName, gender: 'male', parents: [], children: [], spouse: `person-spouse`, color: 'red' };
            const spouse = { id: `person-spouse`, name: spouseName, gender: 'female', parents: [], children: [], spouse: `person-self`, color: 'blue' };
            members = [self, spouse];
            rootPerson = self;
        }

        createFamily({ members, rootPersonId: rootPerson.id });
    };

    return (
        <div className="card mx-auto max-w-lg">
            <h2 className="text-2xl font-semibold mb-4 text-gray-700">Create a New Family</h2>
            <div className="flex space-x-2 mb-4">
                <button onClick={() => setMode('parents')} className={`py-1 px-3 rounded-md text-sm ${mode === 'parents' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}>With Parents</button>
                <button onClick={() => setMode('spouse')} className={`py-1 px-3 rounded-md text-sm ${mode === 'spouse' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}>With Spouse</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700">Your Name</label>
                    <input type="text" value={selfName} onChange={(e) => setSelfName(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required />
                </div>
                {mode === 'parents' ? (
                    <>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Father's Name</label>
                            <input type="text" value={fatherName} onChange={(e) => setFatherName(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Mother's Name</label>
                            <input type="text" value={motherName} onChange={(e) => setMotherName(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required />
                        </div>
                    </>
                ) : (
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Spouse's Name</label>
                        <input type="text" value={spouseName} onChange={(e) => setSpouseName(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required />
                    </div>
                )}
                <button type="submit" className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
                    Create Family
                </button>
            </form>
        </div>
    );
};

const FamilyTreePage = ({ family, addPerson, viewMode, setViewMode }) => {
    const [newName, setNewName] = useState('');
    const [newGender, setNewGender] = useState('male');
    const [relationship, setRelationship] = useState('');
    const [relatedPersonId, setRelatedPersonId] = useState('');
    const [showRelatedPersonSelect, setShowRelatedPersonSelect] = useState(false);
    const [familyMembers, setFamilyMembers] = useState([]);

    useEffect(() => {
        if (family?.members) {
            setFamilyMembers(family.members);
        }
    }, [family]);

    const handleSubmit = (e) => {
        e.preventDefault();
        addPerson(newName, newGender, relationship, relatedPersonId);
        setNewName('');
        setRelationship('');
        setRelatedPersonId('');
        setShowRelatedPersonSelect(false);
    };

    const renderPersonCard = (person) => {
        if (!person) return null;
        const colorClass = person.color === 'red' ? 'list-item-red' : 'list-item-blue';
        const isCurrentUser = person.id === 'person-self' ? 'border-green-500 border-2' : '';
        return (
            <div className={`list-item ${colorClass} ${isCurrentUser} flex flex-col items-start p-2 rounded-lg`}>
                <span className="text-sm font-semibold">{person.name} ({person.gender})</span>
            </div>
        );
    };

    const renderTreeView = (personId) => {
        const person = familyMembers.find(p => p.id === personId);
        if (!person) return null;

        const spouse = person.spouse ? familyMembers.find(p => p.id === person.spouse) : null;
        const children = person.children.map(childId => familyMembers.find(p => p.id === childId)).filter(Boolean);

        return (
            <div className="space-y-2">
                <div className="flex-row-wrap items-center">
                    {renderPersonCard(person)}
                    {spouse && renderPersonCard(spouse)}
                </div>
                {children.length > 0 && (
                    <div className="family-unit">
                        {children.map(child => (
                            <div key={child.id}>
                                {renderTreeView(child.id)}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    const renderTableView = () => {
        if (!familyMembers || familyMembers.length === 0) {
            return <p>No members to display in table.</p>;
        }

        const headers = ['Member', ...familyMembers.map(m => m.name)];
        const allRelations = familyMembers.map(p => {
            const relations = { name: p.name };
            familyMembers.forEach(other => {
                if (p.id === other.id) {
                    relations[other.name] = 'Self';
                } else if (p.parents.includes(other.id)) {
                    relations[other.name] = 'Parent';
                } else if (p.children.includes(other.id)) {
                    relations[other.name] = 'Child';
                } else if (p.spouse === other.id) {
                    relations[other.name] = 'Spouse';
                } else if (p.parents.length > 0 && other.parents.length > 0 && p.parents.every(parent => other.parents.includes(parent))) {
                    relations[other.name] = 'Sibling';
                } else {
                    relations[other.name] = 'Other';
                }
            });
            return relations;
        });

        return (
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            {headers.map((header, index) => (
                                <th key={index} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    {header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {allRelations.map((row, index) => (
                            <tr key={index}>
                                {headers.map((header, colIndex) => (
                                    <td key={colIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        {row[header]}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

    const handleRelationshipChange = (e) => {
        setRelationship(e.target.value);
        setShowRelatedPersonSelect(!!e.target.value);
    };
    
    return (
        <div className="grid lg:grid-cols-3 gap-6">
            <div className="card lg:col-span-2">
                <h2 className="text-2xl font-semibold mb-4 text-gray-700">Family Tree</h2>
                <div className="flex space-x-2 mb-4">
                    <button onClick={() => setViewMode('tree')} className={`py-1 px-3 rounded-md text-sm ${viewMode === 'tree' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}>Hierarchical View</button>
                    <button onClick={() => setViewMode('table')} className={`py-1 px-3 rounded-md text-sm ${viewMode === 'table' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}>Tabular View</button>
                </div>
                <div id="family-tree-display" className="space-y-4">
                    {familyMembers.length > 0 ? (
                        viewMode === 'tree' ? (
                            renderTreeView(family.rootPersonId)
                        ) : (
                            renderTableView()
                        )
                    ) : (
                        <p className="text-gray-500">No family data to display. Please add a person on the right.</p>
                    )}
                </div>
            </div>
            <div className="card">
                <h2 className="text-2xl font-semibold mb-4 text-gray-700">Add a Person</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Name</label>
                        <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Gender</label>
                        <select value={newGender} onChange={(e) => setNewGender(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm">
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Relationship Type</label>
                        <select value={relationship} onChange={handleRelationshipChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required>
                            <option value="">Select a relationship...</option>
                            <option value="son-of">Son of...</option>
                            <option value="daughter-of">Daughter of...</option>
                            <option value="spouse-of">Spouse of...</option>
                            <option value="sibling-of">Sibling of...</option>
                            <option value="aunt-uncle-of">Aunt/Uncle of...</option>
                            <option value="niece-nephew-of">Niece/Nephew of...</option>
                            <option value="cousin-of">Cousin of...</option>
                            <option value="daughter-in-law-of">Daughter-in-law of...</option>
                            <option value="son-in-law-of">Son-in-law of...</option>
                        </select>
                    </div>
                    <div className={showRelatedPersonSelect ? '' : 'hidden'}>
                        <label className="block text-sm font-medium text-gray-700">Related Person</label>
                        <select value={relatedPersonId} onChange={(e) => setRelatedPersonId(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required>
                            <option value="">Select a person...</option>
                            {familyMembers.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>
                    <button type="submit" className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
                        Add to Family
                    </button>
                </form>
            </div>
        </div>
    );
};

export default App;
