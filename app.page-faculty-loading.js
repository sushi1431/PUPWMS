/**
 * Faculty Loading Page Controller Module (Scalable Subject Configuration Track)
 * Implements N-Tier Architecture, Building Filtering, and Real-time Time Scale Recalculation
 */

// 1. THE SAVE LOAD FUNCTION (Form Submission Handler with Real-time Validation Engine)
function saveLoad() {
    const profName = document.getElementById('ld-prof')?.value;
    const subName = document.getElementById('ld-sub')?.value;
    const secName = document.getElementById('ld-sec')?.value;
    const roomName = document.getElementById('ld-room')?.value;
    const dayName = document.getElementById('ld-day')?.value;
    const buildingName = document.getElementById('ld-building')?.value || "Main Campus";
    const loadCategory = document.getElementById('ld-category')?.value || 'Regular Load';
    const unitInput = document.getElementById('ld-units')?.value;
    const timeSlot = document.getElementById('ld-time')?.value;

    if (!profName || !subName || !secName || !roomName || !dayName || !timeSlot) {
        showBanner('Please fill out all schedule assignment choices.', 'error');
        return;
    }

    // Units are now parsed strictly from user entry input for scalability
    const units = parseInt(unitInput) || 3;

    // Find professor in registry to check classification parameters cleanly
    const facultyProfile = facultyRegistry.find(f => f.name === profName);
    
    // Safe fallback configuration layer
    const classification = facultyProfile?.classification || facultyProfile?.employmentType || 'Regular';

    // ─── REAL-TIME BUSINESS LOGIC CEILING CHECKS ───
    const globalRunningTotal = calculateCumulativeLoadHours(profName);
    if ((globalRunningTotal + units) > GLOBAL_MAX_LOAD_CAP) {
        showBanner(`Assignment Rejected: ${profName} will exceed the global cap of ${GLOBAL_MAX_LOAD_CAP} units.`, 'error');
        return;
    }

    // ─── CENTRAL MASTER HARD CONFLICT DETECTION TIMELINE AXIS LAYER ───
    // Directly intercepts and validates against other mapped class assignments
    const conflictDetected = findConflict(dayName, timeSlot, profName, roomName, secName, currentLoadEditId);
    if (conflictDetected) {
        showBanner(`Scheduling Collision: The ${conflictDetected.type} (${conflictDetected.detail}) is already booked during this time range!`, 'error');
        return;
    }

    // Build load record target object 
    const freshLoadEntry = {
        id: currentLoadEditId || Date.now(),
        prof: profName,
        sub: subName, // Mapped decoupled text descriptor string
        sec: secName,
        room: roomName,
        building: buildingName,
        day: dayName,
        time: timeSlot, // Contains pre-computed range string (e.g. "07:00 AM - 10:00 AM")
        sy: document.getElementById('sy-selector')?.value || "A.Y. 2025-2026",
        program: State.activeProgram,
        loadType: loadCategory,
        units: units // Dynamic units value explicitly bound to the schedule assignment entry instance
    };

    if (currentLoadEditId) {
        // Edit Mode Pipeline
        const index = State.db.loads.findIndex(l => l.id === currentLoadEditId);
        if (index !== -1) State.db.loads[index] = freshLoadEntry;
        currentLoadEditId = null;
    } else {
        // Fresh Creation Pipeline
        State.db.loads.push(freshLoadEntry);
    }

    // Save state, clear modal container context, and refresh interface listings
    persistState();
    closeModal();
    showBanner(`Successfully assigned ${subName} (${units} Units) to ${profName}!`, 'success');

    // Cascade update updates across active layout modules
    renderLoadTable();
    if (typeof renderDashboard === 'function') renderDashboard();
}

// 2. THE MODAL GENERATION FUNCTION (Centrally Rendered Framework Frame Engine)
function openAssignLoadModal() {
    const program = State.db.programs[State.activeProgram] || { profs: [], sections: [], subjects: {} };
    const filteredProfs = facultyRegistry.filter(f => f.program === State.activeProgram && f.active !== false);
    
    // Map subject string catalogs cleanly out of the multi-level hierarchy arrays
    const subjectsArray = [];
    if (program.subjects) {
        Object.keys(program.subjects).forEach(year => {
            Object.keys(program.subjects[year]).forEach(sem => {
                program.subjects[year][sem].forEach(subObj => {
                    const subjectString = typeof subObj === 'string' ? subObj : subObj.name;
                    if (subjectString) subjectsArray.push(subjectString);
                });
            });
        });
    }

    openModal({
        title: 'Assign Class Load',
        submitLabel: 'Apply to Schedule',
        body: `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1">Professor</label>
                    <select id="ld-prof" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none font-medium text-slate-800">
                        ${filteredProfs.map(f => `<option value="${f.name}">${f.name}</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1">Subject</label>
                    <select id="ld-sub" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none font-medium text-slate-800">
                        ${subjectsArray.map(sub => `<option value="${sub}">${sub}</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1">Section</label>
                    <select id="ld-sec" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none font-medium text-slate-800">
                        ${(program.sections || []).map(sec => `<option value="${sec}">${sec}</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1">Building Infrastructure</label>
                    <select id="ld-building" onchange="updateModalRoomDropdown()" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none font-medium text-slate-800">
                        <option value="New Building">New Building</option>
                        <option value="Old Building">Old Building</option>
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1">Room Location</label>
                    <select id="ld-room" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none font-medium text-slate-800">
                        </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1">Day of the Week</label>
                    <select id="ld-day" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none font-medium text-slate-800">
                        ${Days.map(d => `<option value="${d}">${d}</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1">Load Classification</label>
                    <select id="ld-category" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none font-medium text-slate-800">
                        <option value="Regular Load">Regular Load</option>
                        <option value="Part-Time Load">Part-Time Load</option>
                        <option value="Temporary Load">Temporary Load</option>
                        <option value="Substitute Load">Substitute Load</option>
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1">Total Distributed Units (Hours)</label>
                    <input id="ld-units" type="number" value="3" min="1" max="6" onchange="updateModalTimeDropdown()" oninput="updateModalTimeDropdown()" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div class="md:col-span-2">
                    <label class="block text-xs font-semibold text-slate-600 mb-1">Target Class Schedule</label>
                    <select id="ld-time" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none font-medium text-slate-800"></select>
                </div>
            </div>
        `,
        onSubmit: () => {
            saveLoad();
        }
    });

    // Execute structural dependencies initializations immediately on frame render
    updateModalRoomDropdown();
    updateModalTimeDropdown();
}

// 3. THE INFRASTRUCTURE ROOM CASCADING FILTER (Filters rooms to match selected building)
function updateModalRoomDropdown() {
    const buildingInput = document.getElementById('ld-building');
    const roomSelect = document.getElementById('ld-room');
    if (!buildingInput || !roomSelect) return;

    const chosenBuilding = buildingInput.value;
    roomSelect.innerHTML = '';

    // Extract records matching building properties from global state model
    const targetedRooms = State.db.rooms.filter(room => {
        if (typeof room === 'string') return false; // Skips non-object old configurations
        return room.building === chosenBuilding;
    });

    targetedRooms.forEach(room => {
        const opt = document.createElement('option');
        opt.value = room.name;
        opt.textContent = room.name;
        roomSelect.appendChild(opt);
    });

    if (targetedRooms.length === 0) {
        roomSelect.innerHTML = '<option value="">No rooms configured in this structure</option>';
    }
}

// 4. THE TIME DROPDOWN RE-CALCULATION UTILITY (Computes intervals up to curfew boundary walls)
function updateModalTimeDropdown() {
    const timeSelect = document.getElementById('ld-time');
    const unitsInput = document.getElementById('ld-units');
    if (!timeSelect || !unitsInput) return;

    const units = parseInt(unitsInput.value) || 1;
    timeSelect.innerHTML = ''; 

    const endCurfewMinutes = parseTimeStr('09:00 PM'); // System threshold curfew

    TimeStarts.forEach(startTime => {
        const startMinutes = parseTimeStr(startTime);
        // Scalable rule pipeline: 1 Unit hour translates to exactly a 60-minute execution block row
        const endMinutes = startMinutes + (units * 60);

        // Ensure current dynamic range fits safely within active scheduling curfew slots
        if (endMinutes <= endCurfewMinutes) {
            const formattedEndTime = formatTime(endMinutes);
            const rangeString = `${startTime} - ${formattedEndTime}`;
            
            const option = document.createElement('option');
            option.value = rangeString;
            option.textContent = rangeString;
            timeSelect.appendChild(option);
        }
    });

    if (timeSelect.options.length === 0) {
        timeSelect.innerHTML = '<option value="">No valid time blocks available for this duration</option>';
    }
}

// 5. MAIN CORE LIFE EVENT LOOP HOOK INITS
document.addEventListener('DOMContentLoaded', function () {
    updateSectionDropdowns();
    updateRoomDropdowns(); // Keeps base global background elements functional 
    renderLoadTable();
});