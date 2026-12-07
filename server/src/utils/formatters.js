function formatTokenLabel(prefix, num) {
  const safePrefix = String(prefix || 'A').trim().toUpperCase();
  const safeNum = Number(num) || 0;
  if (safeNum <= 0) return `${safePrefix}-000`;
  return `${safePrefix}-${String(safeNum).padStart(3, '0')}`;
}

function sanitizeHospitalSummary(hospital) {
  if (!hospital) return undefined;
  return {
    _id: String(hospital._id),
    name: hospital.name,
    nameKn: hospital.nameKn || hospital.name,
    area: hospital.area,
    code: hospital.code,
  };
}

function sanitizeUser(user, hospitalDoc = null) {
  const resolvedHospital =
    hospitalDoc ||
    (user.hospital && typeof user.hospital === 'object' && user.hospital.name
      ? user.hospital
      : null);

  const base = {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
  };

  if (resolvedHospital) {
    base.hospital = sanitizeHospitalSummary(resolvedHospital);
  }

  return base;
}

function formatDepartmentView(dept, waitingCount = 0) {
  const hospitalId =
    dept.hospital && typeof dept.hospital === 'object' && dept.hospital._id
      ? String(dept.hospital._id)
      : String(dept.hospital);

  const currentToken = Number(dept.currentToken) || 0;

  return {
    _id: String(dept._id),
    hospitalId,
    name: dept.name,
    nameKn: dept.nameKn || dept.name,
    prefix: dept.prefix,
    room: dept.room || `Counter ${dept.prefix}`,
    currentToken,
    currentLabel: formatTokenLabel(dept.prefix, currentToken),
    lastIssuedToken: Number(dept.lastIssuedToken) || 0,
    avgServiceMins: Number(dept.avgServiceMins) || 6,
    servedToday: Number(dept.servedToday) || 0,
    skippedToday: Number(dept.skippedToday) || 0,
    status: dept.status || 'open',
    waitingCount: Number(waitingCount) || 0,
  };
}

function formatHospitalView(hospital, departmentViews = []) {
  const totalWaiting = departmentViews.reduce((acc, d) => acc + (d.waitingCount || 0), 0);
  return {
    _id: String(hospital._id),
    name: hospital.name,
    nameKn: hospital.nameKn || hospital.name,
    code: hospital.code,
    area: hospital.area,
    address: hospital.address || '',
    phone: hospital.phone || '',
    ...(hospital.established ? { established: hospital.established } : {}),
    ...(hospital.location ? { location: hospital.location } : {}),
    totalWaiting,
    departments: departmentViews,
  };
}

function formatHospitalPublic(hospital) {
  return {
    _id: String(hospital._id),
    name: hospital.name,
    nameKn: hospital.nameKn || hospital.name,
    code: hospital.code,
    area: hospital.area,
    address: hospital.address || '',
    phone: hospital.phone || '',
  };
}

function formatTokenView(token, { hospital, department, peopleAhead = 0 }) {
  const avgServiceMins = Number(department?.avgServiceMins) || 6;
  const computedPeopleAhead = token.status === 'waiting' ? Math.max(0, Number(peopleAhead) || 0) : 0;
  const etaMinutes = token.status === 'waiting' ? computedPeopleAhead * avgServiceMins : 0;

  const hospitalId =
    hospital?._id ||
    (token.hospital && typeof token.hospital === 'object' ? token.hospital._id : token.hospital);
  const deptId =
    department?._id ||
    (token.department && typeof token.department === 'object'
      ? token.department._id
      : token.department);

  return {
    _id: String(token._id),
    number: Number(token.number),
    label: token.label,
    status: token.status,
    peopleAhead: computedPeopleAhead,
    etaMinutes,
    issuedAt: token.issuedAt ? new Date(token.issuedAt).toISOString() : null,
    calledAt: token.calledAt ? new Date(token.calledAt).toISOString() : null,
    completedAt: token.completedAt ? new Date(token.completedAt).toISOString() : null,
    skippedAt: token.skippedAt ? new Date(token.skippedAt).toISOString() : null,
    cancelledAt: token.cancelledAt ? new Date(token.cancelledAt).toISOString() : null,
    patientName: token.patientName || 'Walk-in Patient',
    patientPhone: token.patientPhone || '',
    hospital: hospital
      ? {
          _id: String(hospital._id),
          name: hospital.name,
          nameKn: hospital.nameKn || hospital.name,
          area: hospital.area,
          code: hospital.code,
          address: hospital.address || '',
        }
      : { _id: String(hospitalId), name: 'Hospital' },
    department: department
      ? {
          _id: String(department._id),
          name: department.name,
          nameKn: department.nameKn || department.name,
          prefix: department.prefix,
          room: department.room || `Counter ${department.prefix}`,
          currentToken: Number(department.currentToken) || 0,
          currentLabel: formatTokenLabel(department.prefix, Number(department.currentToken) || 0),
          avgServiceMins,
          status: department.status || 'open',
        }
      : { _id: String(deptId), name: 'Department', prefix: 'A' },
  };
}

module.exports = {
  formatTokenLabel,
  sanitizeHospitalSummary,
  sanitizeUser,
  formatDepartmentView,
  formatHospitalView,
  formatHospitalPublic,
  formatTokenView,
};
