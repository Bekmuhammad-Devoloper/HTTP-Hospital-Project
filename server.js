const url = require('node:url')
const http = require('node:http')
const { ResData } = require('./lib/resData')
const { genderTypes, statusTypes } = require('./enum/enum.types')
const { Departments } = require('./module/department.module')
const { Doctor } = require('./module/doctor.module')
const { MedicalRecord } = require('./module/medical.record.module')
const { Medicine } = require('./module/medicine.module')
const { Patient } = require('./module/patient.module')
const { Prescription } = require('./module/prescription.module')
const { isValidEmail, isValidPhone, isValidDate, isValidBloodType } = require('./lib/isValid')

const departments = []
const doctors = []
const patients = []
const medicalRecords = []
const medicines = []
const prescriptions = []

const server = http.createServer((req, res) => {
    function parseUrl(pathname) {
        const parts = pathname.split('/').filter(part => part.length > 0)
        return {
            moduleName: parts[0],
            id: parts[1],
            subResource: parts[2]
        }
    }

    const { moduleName, id, subResource } = parseUrl(url.parse(req.url).pathname)
    const method = req.method
    res.setHeader('Content-Type', 'application/json')

    if (moduleName === 'departments') {
        // GET ALL
        if (method === 'GET' && !id && !subResource) {
            const response = new ResData(200, 'All departments retrieved successfully', departments)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'GET' && id) {
            if (subResource === 'doctors') {
                const department = departments.find(d => d.id === id)
                if (!department) {
                    const response = new ResData(404, 'Department not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                const departmentDoctors = doctors.filter(d => d.department_id === id)
                const response = new ResData(200, 'Department doctors retrieved successfully', departmentDoctors)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            else if (subResource === 'head-doctor') {
                const department = departments.find(d => d.id === id)
                if (!department) {
                    const response = new ResData(404, 'Department not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                if (!department.head_doctor_id) {
                    const response = new ResData(404, 'Department has no head doctor!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                const headDoctor = doctors.find(doc => doc.id === department.head_doctor_id)
                if (!headDoctor) {
                    const response = new ResData(404, 'Head doctor not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                const response = new ResData(200, 'Head doctor retrieved successfully', headDoctor)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            else if (!subResource) {
                const department = departments.find(d => d.id === id)
                if (!department) {
                    const response = new ResData(404, 'Department not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                const response = new ResData(200, 'Department retrieved successfully', department)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            } else {
                const response = new ResData(404, 'Invalid subresource!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }
        }

        else if (method === 'DELETE' && id) {
            const departmentIndex = departments.findIndex(el => el.id === id)
            if (departmentIndex === -1) {
                const response = new ResData(404, 'Department not found!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            const departmentDoctors = doctors.filter(doc => doc.department_id === id)
            if (departmentDoctors.length > 0) {
                const response = new ResData(400, 'Cannot delete department with existing doctors!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            const deletedDepartment = departments.splice(departmentIndex, 1)[0]
            const response = new ResData(200, 'Department deleted successfully!', deletedDepartment)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'POST') {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk.toString()
            })
            req.on('end', () => {
                let body = {}
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                if (!body.name || typeof body.name !== 'string' || body.name.trim().length === 0) {
                    const response = new ResData(400, 'Name is required and must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (body.description !== undefined && typeof body.description !== 'string') {
                    const response = new ResData(400, 'Description must be a string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (body.head_doctor_id !== undefined && body.head_doctor_id !== null) {
                    if (typeof body.head_doctor_id !== 'string' || body.head_doctor_id.trim().length === 0) {
                        const response = new ResData(400, 'Head doctor ID must be a valid string or null!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }

                    const headDoctor = doctors.find(d => d.id === body.head_doctor_id)
                    if (!headDoctor) {
                        const response = new ResData(400, 'Head doctor with provided ID does not exist!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }

                    const existingHeadDept = departments.find(d => d.head_doctor_id === body.head_doctor_id)
                    if (existingHeadDept) {
                        const response = new ResData(400, 'Doctor is already head of another department!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                if (!body.phone || typeof body.phone !== 'string' || !isValidPhone(body.phone)) {
                    const response = new ResData(400, 'Phone is required and must be in valid format!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (body.floor === undefined || typeof body.floor !== 'number' || body.floor < 0 || !Number.isInteger(body.floor)) {
                    const response = new ResData(400, 'Floor is required and must be a non-negative integer!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const newDepartment = new Departments(
                    body.name.trim(),
                    body.description ? body.description.trim() : null,
                    body.head_doctor_id || null,
                    body.phone.trim(),
                    body.floor
                )
                departments.push(newDepartment)

                const response = new ResData(201, 'Department created successfully!', newDepartment)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        }

        else if (method === 'PUT' && id) {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk.toString()
            })
            req.on('end', () => {
                const departmentIndex = departments.findIndex(f => f.id === id)
                if (departmentIndex === -1) {
                    const response = new ResData(404, 'Department not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                let body = {}
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                const department = departments[departmentIndex]

                if (body.name !== undefined) {
                    if (typeof body.name !== 'string' || body.name.trim().length === 0) {
                        const response = new ResData(400, 'Name must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    department.name = body.name.trim()
                }

                if (body.description !== undefined) {
                    if (body.description !== null && typeof body.description !== 'string') {
                        const response = new ResData(400, 'Description must be a string or null!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    department.description = body.description ? body.description.trim() : null
                }

                if (body.head_doctor_id !== undefined) {
                    if (body.head_doctor_id !== null) {
                        if (typeof body.head_doctor_id !== 'string' || body.head_doctor_id.trim().length === 0) {
                            const response = new ResData(400, 'Head doctor ID must be a valid string or null!')
                            res.writeHead(response.statusCode)
                            res.end(JSON.stringify(response))
                            return
                        }

                        const headDoctor = doctors.find(d => d.id === body.head_doctor_id)
                        if (!headDoctor) {
                            const response = new ResData(400, 'Head doctor with provided ID does not exist!')
                            res.writeHead(response.statusCode)
                            res.end(JSON.stringify(response))
                            return
                        }

                        const existingHeadDept = departments.find(d => d.head_doctor_id === body.head_doctor_id && d.id !== id)
                        if (existingHeadDept) {
                            const response = new ResData(400, 'Doctor is already head of another department!')
                            res.writeHead(response.statusCode)
                            res.end(JSON.stringify(response))
                            return
                        }
                    }
                    department.head_doctor_id = body.head_doctor_id
                }

                if (body.phone !== undefined) {
                    if (typeof body.phone !== 'string' || !isValidPhone(body.phone)) {
                        const response = new ResData(400, 'Phone must be in valid format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    department.phone = body.phone.trim()
                }

                if (body.floor !== undefined) {
                    if (typeof body.floor !== 'number' || body.floor < 0 || !Number.isInteger(body.floor)) {
                        const response = new ResData(400, 'Floor must be a non-negative integer!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    department.floor = body.floor
                }

                const response = new ResData(200, 'Department updated successfully!', department)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        }

        else {
            const response = new ResData(405, 'Method not allowed!')
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }
    }

    else if (moduleName === 'doctors') {
        if (method === 'GET' && !id && !subResource) {
            const response = new ResData(200, 'All doctors retrieved successfully', doctors)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'GET' && id) {
            if (subResource === 'patients') {
                const doctor = doctors.find(d => d.id === id)
                if (!doctor) {
                    const response = new ResData(404, 'Doctor not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const doctorMedicalRecords = medicalRecords.filter(record => record.doctor_id === id)
                const patientIds = [...new Set(doctorMedicalRecords.map(record => record.patient_id))]
                const doctorPatients = patients.filter(patient => patientIds.includes(patient.id))

                const response = new ResData(200, 'Doctor patients retrieved successfully', doctorPatients)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            else if (subResource === 'medical-records') {
                const doctor = doctors.find(d => d.id === id)
                if (!doctor) {
                    const response = new ResData(404, 'Doctor not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const doctorMedicalRecords = medicalRecords.filter(record => record.doctor_id === id)
                const response = new ResData(200, 'Doctor medical records retrieved successfully', doctorMedicalRecords)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            else if (!subResource) {
                const doctor = doctors.find(doc => doc.id === id)
                if (!doctor) {
                    const response = new ResData(404, 'Doctor not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                const response = new ResData(200, 'Doctor retrieved successfully', doctor)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            } else {
                const response = new ResData(404, 'Invalid subresource!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }
        }

        else if (method === 'DELETE' && id) {
            const doctorIndex = doctors.findIndex(doc => doc.id === id)
            if (doctorIndex === -1) {
                const response = new ResData(404, 'Doctor not found!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            const doctor = doctors[doctorIndex]

            const doctorMedicalRecords = medicalRecords.filter(record => record.doctor_id === id)
            if (doctorMedicalRecords.length > 0) {
                const response = new ResData(400, 'Cannot delete doctor with existing medical records!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            if (doctor.is_head) {
                const department = departments.find(d => d.head_doctor_id === id)
                if (department) {
                    department.head_doctor_id = null
                }
                doctor.is_head = false
            }

            const deletedDoctor = doctors.splice(doctorIndex, 1)[0]
            const response = new ResData(200, 'Doctor deleted successfully!', deletedDoctor)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'POST') {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk.toString()
            })
            req.on('end', () => {
                let body = {}
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                if (!body.first_name || typeof body.first_name !== 'string' || body.first_name.trim().length === 0) {
                    const response = new ResData(400, 'First name is required and must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.last_name || typeof body.last_name !== 'string' || body.last_name.trim().length === 0) {
                    const response = new ResData(400, 'Last name is required and must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.specialization || typeof body.specialization !== 'string' || body.specialization.trim().length === 0) {
                    const response = new ResData(400, 'Specialization is required and must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.phone || typeof body.phone !== 'string' || !isValidPhone(body.phone)) {
                    const response = new ResData(400, 'Phone is required and must be in valid format!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.email || typeof body.email !== 'string' || !isValidEmail(body.email)) {
                    const response = new ResData(400, 'Email is required and must be in valid format!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const existingEmailDoctor = doctors.find(d => d.email.toLowerCase() === body.email.toLowerCase())
                if (existingEmailDoctor) {
                    const response = new ResData(400, 'Email already exists!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.department_id || typeof body.department_id !== 'string' || body.department_id.trim().length === 0) {
                    const response = new ResData(400, 'Department ID is required and must be a valid string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const department = departments.find(d => d.id === body.department_id)
                if (!department) {
                    const response = new ResData(400, 'Department with provided ID does not exist!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.license_number || typeof body.license_number !== 'string' || body.license_number.trim().length === 0) {
                    const response = new ResData(400, 'License number is required and must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const existingLicenseDoctor = doctors.find(d => d.license_number === body.license_number.trim())
                if (existingLicenseDoctor) {
                    const response = new ResData(400, 'License number already exists!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (body.is_head !== undefined && typeof body.is_head !== 'boolean') {
                    const response = new ResData(400, 'is_head must be a boolean value!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (body.is_head === true) {
                    const departmentHeadDoctor = doctors.find(d => d.department_id === body.department_id && d.is_head === true)
                    if (departmentHeadDoctor) {
                        const response = new ResData(400, 'Department already has a head doctor!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                const newDoctor = new Doctor(
                    body.first_name.trim(),
                    body.last_name.trim(),
                    body.specialization.trim(),
                    body.phone.trim(),
                    body.email.trim().toLowerCase(),
                    body.department_id,
                    body.license_number.trim(),
                    body.is_head || false
                )

                doctors.push(newDoctor)

                if (newDoctor.is_head) {
                    const dept = departments.find(d => d.id === body.department_id)
                    if (dept) {
                        dept.head_doctor_id = newDoctor.id
                    }
                }

                const response = new ResData(201, 'Doctor created successfully!', newDoctor)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        }

        else if (method === 'PUT' && id) {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk.toString()
            })
            req.on('end', () => {
                const doctorIndex = doctors.findIndex(d => d.id === id)
                if (doctorIndex === -1) {
                    const response = new ResData(404, 'Doctor not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                let body = {}
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                const doctor = doctors[doctorIndex]
                const oldDepartmentId = doctor.department_id
                const wasHead = doctor.is_head

                if (body.first_name !== undefined) {
                    if (typeof body.first_name !== 'string' || body.first_name.trim().length === 0) {
                        const response = new ResData(400, 'First name must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    doctor.first_name = body.first_name.trim()
                }

                if (body.last_name !== undefined) {
                    if (typeof body.last_name !== 'string' || body.last_name.trim().length === 0) {
                        const response = new ResData(400, 'Last name must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    doctor.last_name = body.last_name.trim()
                }

                if (body.specialization !== undefined) {
                    if (typeof body.specialization !== 'string' || body.specialization.trim().length === 0) {
                        const response = new ResData(400, 'Specialization must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    doctor.specialization = body.specialization.trim()
                }

                if (body.phone !== undefined) {
                    if (typeof body.phone !== 'string' || !isValidPhone(body.phone)) {
                        const response = new ResData(400, 'Phone must be in valid format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    doctor.phone = body.phone.trim()
                }

                if (body.email !== undefined) {
                    if (typeof body.email !== 'string' || !isValidEmail(body.email)) {
                        const response = new ResData(400, 'Email must be in valid format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }

                    const existingEmailDoctor = doctors.find(d => d.email.toLowerCase() === body.email.toLowerCase() && d.id !== id)
                    if (existingEmailDoctor) {
                        const response = new ResData(400, 'Email already exists!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    doctor.email = body.email.trim().toLowerCase()
                }

                if (body.department_id !== undefined) {
                    if (typeof body.department_id !== 'string' || body.department_id.trim().length === 0) {
                        const response = new ResData(400, 'Department ID must be a valid string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }

                    const department = departments.find(d => d.id === body.department_id)
                    if (!department) {
                        const response = new ResData(400, 'Department with provided ID does not exist!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    doctor.department_id = body.department_id
                }

                if (body.license_number !== undefined) {
                    if (typeof body.license_number !== 'string' || body.license_number.trim().length === 0) {
                        const response = new ResData(400, 'License number must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }

                    const existingLicenseDoctor = doctors.find(d => d.license_number === body.license_number.trim() && d.id !== id)
                    if (existingLicenseDoctor) {
                        const response = new ResData(400, 'License number already exists!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    doctor.license_number = body.license_number.trim()
                }

                if (body.is_head !== undefined) {
                    if (typeof body.is_head !== 'boolean') {
                        const response = new ResData(400, 'is_head must be a boolean value!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }

                    if (body.is_head === true && !wasHead) {
                        const departmentHeadDoctor = doctors.find(d => d.department_id === doctor.department_id && d.is_head === true && d.id !== id)
                        if (departmentHeadDoctor) {
                            const response = new ResData(400, 'Department already has a head doctor!')
                            res.writeHead(response.statusCode)
                            res.end(JSON.stringify(response))
                            return
                        }
                    }

                    doctor.is_head = body.is_head
                }

                if (wasHead && (!doctor.is_head || doctor.department_id !== oldDepartmentId)) {
                    const oldDept = departments.find(d => d.id === oldDepartmentId)
                    if (oldDept && oldDept.head_doctor_id === id) {
                        oldDept.head_doctor_id = null
                    }
                }

                if (doctor.is_head) {
                    const currentDept = departments.find(d => d.id === doctor.department_id)
                    if (currentDept) {
                        currentDept.head_doctor_id = id
                    }
                }

                const response = new ResData(200, 'Doctor updated successfully!', doctor)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        }

        else {
            const response = new ResData(405, 'Method not allowed!')
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }
    }

    else if (moduleName === 'patients') {
        if (method === 'GET' && !id && !subResource) {
            const response = new ResData(200, 'All patients retrieved successfully', patients)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'GET' && id) {
            if (subResource === 'medical-records') {
                const patient = patients.find(p => p.id === id)
                if (!patient) {
                    const response = new ResData(404, 'Patient not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const patientMedicalRecords = medicalRecords.filter(record => record.patient_id === id)
                const response = new ResData(200, 'Patient medical records retrieved successfully', patientMedicalRecords)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            else if (subResource === 'prescriptions') {
                const patient = patients.find(p => p.id === id)
                if (!patient) {
                    const response = new ResData(404, 'Patient not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const patientMedicalRecords = medicalRecords.filter(record => record.patient_id === id)
                const medicalRecordIds = patientMedicalRecords.map(record => record.id)
                const patientPrescriptions = prescriptions.filter(prescription => medicalRecordIds.includes(prescription.medical_record_id))

                const response = new ResData(200, 'Patient prescriptions retrieved successfully', patientPrescriptions)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            else if (!subResource) {
                const patient = patients.find(p => p.id === id)
                if (!patient) {
                    const response = new ResData(404, 'Patient not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                const response = new ResData(200, 'Patient retrieved successfully', patient)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            } else {
                const response = new ResData(404, 'Invalid subresource!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }
        }

        else if (method === 'DELETE' && id) {
            const patientIndex = patients.findIndex(p => p.id === id)
            if (patientIndex === -1) {
                const response = new ResData(404, 'Patient not found!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            const patientMedicalRecords = medicalRecords.filter(record => record.patient_id === id)
            if (patientMedicalRecords.length > 0) {
                const response = new ResData(400, 'Cannot delete patient with existing medical records!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            const deletedPatient = patients.splice(patientIndex, 1)[0]
            const response = new ResData(200, 'Patient deleted successfully!', deletedPatient)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'POST') {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk.toString()
            })
            req.on('end', () => {
                let body = {}
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                if (!body.first_name || typeof body.first_name !== 'string' || body.first_name.trim().length === 0) {
                    const response = new ResData(400, 'First name is required and must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.last_name || typeof body.last_name !== 'string' || body.last_name.trim().length === 0) {
                    const response = new ResData(400, 'Last name is required and must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.birth_date || typeof body.birth_date !== 'string' || !isValidDate(body.birth_date)) {
                    const response = new ResData(400, 'Birth date is required and must be in YYYY-MM-DD format!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.gender || !genderTypes.includes(body.gender)) {
                    const response = new ResData(400, 'Gender is required and must be either "male" or "female"!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.phone || typeof body.phone !== 'string' || !isValidPhone(body.phone)) {
                    const response = new ResData(400, 'Phone is required and must be in valid format!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (body.address !== undefined && typeof body.address !== 'string') {
                    const response = new ResData(400, 'Address must be a string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.blood_type || !isValidBloodType(body.blood_type)) {
                    const response = new ResData(400, 'Blood type is required and must be valid (A+, A-, B+, B-, AB+, AB-, O+, O-)!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const newPatient = new Patient(
                    body.first_name.trim(),
                    body.last_name.trim(),
                    body.birth_date,
                    body.gender,
                    body.phone.trim(),
                    body.address ? body.address.trim() : null,
                    body.blood_type
                )

                patients.push(newPatient)

                const response = new ResData(201, 'Patient created successfully!', newPatient)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        }

        else if (method === 'PUT' && id) {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk.toString()
            })
            req.on('end', () => {
                const patientIndex = patients.findIndex(p => p.id === id)
                if (patientIndex === -1) {
                    const response = new ResData(404, 'Patient not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                let body = {}
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                const patient = patients[patientIndex]

                if (body.first_name !== undefined) {
                    if (typeof body.first_name !== 'string' || body.first_name.trim().length === 0) {
                        const response = new ResData(400, 'First name must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    patient.first_name = body.first_name.trim()
                }

                if (body.last_name !== undefined) {
                    if (typeof body.last_name !== 'string' || body.last_name.trim().length === 0) {
                        const response = new ResData(400, 'Last name must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    patient.last_name = body.last_name.trim()
                }

                if (body.birth_date !== undefined) {
                    if (typeof body.birth_date !== 'string' || !isValidDate(body.birth_date)) {
                        const response = new ResData(400, 'Birth date must be in YYYY-MM-DD format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    patient.birth_date = body.birth_date
                }

                if (body.gender !== undefined) {
                    if (!genderTypes.includes(body.gender)) {
                        const response = new ResData(400, 'Gender must be either "male" or "female"!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    patient.gender = body.gender
                }

                if (body.phone !== undefined) {
                    if (typeof body.phone !== 'string' || !isValidPhone(body.phone)) {
                        const response = new ResData(400, 'Phone must be in valid format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    patient.phone = body.phone.trim()
                }

                if (body.address !== undefined) {
                    if (body.address !== null && typeof body.address !== 'string') {
                        const response = new ResData(400, 'Address must be a string or null!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    patient.address = body.address ? body.address.trim() : null
                }

                if (body.blood_type !== undefined) {
                    if (!isValidBloodType(body.blood_type)) {
                        const response = new ResData(400, 'Blood type must be valid (A+, A-, B+, B-, AB+, AB-, O+, O-)!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    patient.blood_type = body.blood_type
                }

                const response = new ResData(200, 'Patient updated successfully!', patient)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        }

        else {
            const response = new ResData(405, 'Method not allowed!')
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }
    } else if (moduleName === 'medical-records') {
        if (method === 'GET' && !id && !subResource) {
            const response = new ResData(200, 'success', medicalRecords)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'GET' && id) {
            if (subResource === 'prescriptions') {
                const medical_record = medicalRecords.find((m) => m.id === id)
                if (!medical_record) {
                    const response = new ResData(404, 'Medical Records not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const medical_records_prescriptions = prescriptions.filter((p) => p.medical_record_id === id)
                const response = new ResData(200, 'Patient medical records retrieved successfully', medical_records_prescriptions)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            else if (!subResource) {
                const medical_record = medicalRecords.find((m) => m.id === id)
                if (!medical_record) {
                    const response = new ResData(400, 'Medical Records not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                const response = new ResData(200, 'Medical record retrieved successfully', medical_record)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            } else {
                const response = new ResData(404, 'Invalid subresource!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }
        }
        else if (method === 'DELETE' && id) {
            const medical_record_index = medicalRecords.findIndex((m) => m.id === id)
            if (medical_record_index === -1) {
                const response = new ResData(404, 'Medical Records not found!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            const medical_record_prescriptions = prescriptions.filter((p) => p.medical_record_id === id)
            if (medical_record_prescriptions.length > 0) {
                const response = new ResData(400, 'Cannot delete Medical Records with existing medical records!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            const deletedMedicalRecords = medicalRecords.splice(medical_record_index, 1)[0]
            const response = new ResData(200, 'Medical Records deleted successfully!', deletedMedicalRecords)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }
        else if (method === 'POST') {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk.toString()
            })
            req.on('end', () => {
                let body = {}
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                if (!body.patient_id || typeof body.patient_id !== 'string' || body.patient_id.trim().length === 0) {
                    const response = new ResData(400, 'Patient ID is required and must be a valid string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const patient = patients.find(p => p.id === body.patient_id)
                if (!patient) {
                    const response = new ResData(400, 'Patient with provided ID does not exist!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.doctor_id || typeof body.doctor_id !== 'string' || body.doctor_id.trim().length === 0) {
                    const response = new ResData(400, 'Doctor ID is required and must be a valid string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const doctor = doctors.find(d => d.id === body.doctor_id)
                if (!doctor) {
                    const response = new ResData(400, 'Doctor with provided ID does not exist!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.visit_date || typeof body.visit_date !== 'string' || !isValidDate(body.visit_date)) {
                    const response = new ResData(400, 'Visit date is required and must be in YYYY-MM-DD format!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.diagnosis || typeof body.diagnosis !== 'string' || body.diagnosis.trim().length === 0) {
                    const response = new ResData(400, 'Diagnosis is required and must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.treatment || typeof body.treatment !== 'string' || body.treatment.trim().length === 0) {
                    const response = new ResData(400, 'Treatment is required and must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.status || !statusTypes.includes(body.status)) {
                    const response = new ResData(400, 'Status is required and must be either "active" or "completed"!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const newMedicalRecord = new MedicalRecord(
                    body.patient_id,
                    body.doctor_id,
                    body.visit_date,
                    body.diagnosis.trim(),
                    body.treatment.trim(),
                    body.status
                )

                medicalRecords.push(newMedicalRecord)

                const response = new ResData(201, 'Medical record created successfully!', newMedicalRecord)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        }

        else if (method === "PUT" && id) {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk.toString()
            })

            req.on('end', () => {
                const medical_record_index = medicalRecords.findIndex(m => m.id === id)
                if (medical_record_index === -1) {
                    const response = new ResData(404, 'Patient not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                let body = {}
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }
                const medical_record = medicalRecords[medical_record_index]
                if (body.patient_id !== undefined) {
                    if (typeof body.patient_id !== 'string' || body.patient_id.trim().length === 0) {
                        const response = new ResData(400, 'Patient ID must be a valid string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }

                    const patient = patients.find(p => p.id === body.patient_id)
                    if (!patient) {
                        const response = new ResData(400, 'Patient with provided ID does not exist!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    medical_record.patient_id = body.patient_id
                }

                if (body.doctor_id !== undefined) {
                    if (typeof body.doctor_id !== 'string' || body.doctor_id.trim().length === 0) {
                        const response = new ResData(400, 'Doctor with provided ID does not exist!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    const doctor = doctors.find((d) => d.id === body.doctor_id)
                    if (!doctor) {
                        const response = new ResData(400, 'Doctor with provided ID does not exist!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }

                    medical_record.doctor_id = body.doctor_id
                }

                if (body.visit_date !== undefined) {
                    if (typeof body.visit_date !== 'string' || !isValidDate(body.visit_date)) {
                        const response = new ResData(400, 'Visit date must be in YYYY-MM-DD format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    medical_record.visit_date = body.visit_date
                }

                if (body.diagnosis !== undefined) {
                    if (typeof body.diagnosis !== 'string' || body.diagnosis.trim().length === 0) {
                        const response = new ResData(400, 'Diagnosis must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    medical_record.diagnosis = body.diagnosis.trim()
                }

                if (body.treatment !== undefined) {
                    if (typeof body.treatment !== 'string' || body.treatment.trim().length === 0) {
                        const response = new ResData(400, 'Treatment must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    medical_record.treatment = body.treatment.trim()
                }

                if (body.status !== undefined) {
                    if (!statusTypes.includes(body.status)) {
                        const response = new ResData(400, 'Status must be either "active" or "completed"!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    medical_record.status = body.status
                }

                const response = new ResData(200, 'Medical record updated successfully!', medical_record)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        }
    } else if (moduleName === 'medicines') {
        if (method === "GET" && !id && !subResource) {
            const response = new ResData(200, 'All Medicines retrived successfully', medicines)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'GET' && id) {
            if (subResource === 'low-stock') {
                const lowStockMedicines = medicines.filter((m) => m.stock_quantity <= 10)
                const response = new ResData(200, 'Low stock medicines retrieved successfully', lowStockMedicines)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            else if (subResource === 'expired') {
                const currentDate = new Date()
                const expiredMedicines = medicines.filter(medicine => {
                    if (medicine.expiry_date) {
                        const expiryDate = new Date(medicine.expiry_date)
                        return expiryDate < currentDate
                    }
                    return false
                })
                const response = new ResData(200, 'Expired medicines retrieved successfully', expiredMedicines)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            } else if (!subResource) {
                const medicine = medicines.find((m) => m.id === id)
                if (!medicine) {
                    const response = new ResData(404, 'Medicine not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                const response = new ResData(200, 'Medicine retrieved successfully', medicine)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            } else {
                const response = new ResData(404, 'Invalid subresource!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }
        } else if (method === 'DELETE' && id) {
            const medicineIndex = medicines.findIndex((m) => m.id === id)
            if (medicineIndex === -1) {
                const response = new ResData(404, 'Medicine not found!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }

            const deletedMedicine = medicines.splice(medicineIndex, 1)[0]
            const response = new ResData(200, 'Medicine deleted successfully!', deletedMedicine)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }
        else if (method === 'POST') {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk
            })
            let body = {}
            req.on('end', () => {
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                if (!body.name || typeof body.name !== 'string' || body.name.trim().length === 0) {
                    const response = new ResData(400, 'Name is required and must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (body.manufacturer !== undefined) {
                    if (typeof body.manufacturer !== 'string' || body.manufacturer.trim().length === 0) {
                        const response = new ResData(400, 'Manufacturer is required and must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                if (body.stock_quantity !== undefined) {
                    if (typeof body.stock_quantity !== 'number' || body.stock_quantity < 0) {
                        const response = new ResData(400, 'Stock quantity must be a non-negative number!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                if (body.price !== undefined) {
                    if (typeof body.price !== 'number' || body.price < 0) {
                        const response = new ResData(400, 'Price must be a non-negative number!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }
                if (body.prescription_required !== undefined) {
                    if (typeof body.prescription_required !== 'boolean') {
                        const response = new ResData(400, 'Prescription required must be a boolean value!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                const newMedicine = new Medicine(body.name.trim(), body.manufacturer.trim(), body.price, body.stock_quantity, body.prescription_required)
                medicines.push(newMedicine)
                const response = new ResData(201, 'Medicine created successfully!', newMedicine)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        } else if (method === 'PUT' && id) {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk.toString()
            })

            req.on('end', () => {
                const medicineIndex = medicines.findIndex(p => p.id === id)
                if (medicineIndex === -1) {
                    const response = new ResData(404, 'Medicine not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                let body = {}
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }
                const medicine = medicines[medicineIndex]

                if (body.name !== undefined) {
                    if (typeof body.name !== 'string' || body.name.trim().length === 0) {
                        const response = new ResData(400, 'Name is required and must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    medicine.name = body.name.trim()
                }
                if (body.manufacturer !== undefined) {
                    if (typeof body.manufacturer !== 'string' || body.manufacturer.trim().length === 0) {
                        const response = new ResData(400, 'Manufacturer is required and must be a non-empty string!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    medicine.manufacturer = body.manufacturer.trim()
                }

                if (body.stock_quantity !== undefined) {
                    if (typeof body.stock_quantity !== 'number' || body.stock_quantity < 0) {
                        const response = new ResData(400, 'Stock quantity must be a non-negative number!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    medicine.stock_quantity = body.stock_quantity
                }

                if (body.price !== undefined) {
                    if (typeof body.price !== 'number' || body.price < 0) {
                        const response = new ResData(400, 'Price must be a non-negative number!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    medicine.price = body.price
                }
                if (body.prescription_required !== undefined) {
                    if (typeof body.prescription_required !== 'boolean') {
                        const response = new ResData(400, 'Prescription required must be a boolean value!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                    medicine.prescription_required = body.prescription_required
                }
                const response = new ResData(200, 'Medicine updated successfully!', medicine)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        } else {
            const response = new ResData(405, 'Method not allowed!')
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }
    } else if (moduleName === 'prescriptions') {
        if (method === 'GET' && !id && !subResource) {
            const response = new ResData(200, 'All prescriptions retrived successfully!', prescriptions)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'GET' && id && !subResource) {
            const prescription = prescriptions.find((p) => p.id === id)
            if (!prescription) {
                const response = new ResData(404, 'Prescriptions not found!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }
            const response = new ResData(200, 'All prescriptions retrieved successfully!', prescription)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'DELETE' && id) {
            const prescriptionIndex = prescriptions.findIndex((p) => p.id === id)
            if (prescriptionIndex === -1) {
                const response = new ResData(404, 'Prescriptions not found!')
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            }
            const deletedprescription = prescriptions.splice(prescriptionIndex, 1)[0]
            const response = new ResData(200, 'Deleted Prescription successfully!', deletedprescription)
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }

        else if (method === 'POST') {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk
            })
            let body = {}
            req.on('end', () => {
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }

                if (!body.medical_record_id) {
                    const response = new ResData(400, 'Medical record ID is required!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (typeof body.medical_record_id !== 'string' || body.medical_record_id.trim() === '') {
                    const response = new ResData(400, 'Medical record ID must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const medicalRecord = medicalRecords.find(mr => mr.id === body.medical_record_id)
                if (!medicalRecord) {
                    const response = new ResData(400, 'Medical record with provided ID does not exist!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.medicine_id) {
                    const response = new ResData(400, 'Medicine ID is required!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (typeof body.medicine_id !== 'string' || body.medicine_id.trim() === '') {
                    const response = new ResData(400, 'Medicine ID must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const medicine = medicines.find(m => m.id === body.medicine_id)
                if (!medicine) {
                    const response = new ResData(400, 'Medicine with provided ID does not exist!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.dosage) {
                    const response = new ResData(400, 'Dosage is required!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (typeof body.dosage !== 'string' || body.dosage.trim() === '') {
                    const response = new ResData(400, 'Dosage must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.frequency) {
                    const response = new ResData(400, 'Frequency is required!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (typeof body.frequency !== 'string' || body.frequency.trim() === '') {
                    const response = new ResData(400, 'Frequency must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.duration) {
                    const response = new ResData(400, 'Duration is required!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (typeof body.duration !== 'string' || body.duration.trim() === '') {
                    const response = new ResData(400, 'Duration must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const newPrescription = new Prescription(
                    body.medical_record_id,
                    body.medicine_id,
                    body.dosage.trim(),
                    body.frequency.trim(),
                    body.duration.trim()
                )

                prescriptions.push(newPrescription)

                const response = new ResData(201, 'Prescription created successfully!', newPrescription)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        } else if (method === 'PUT' && id) {
            let reqData = ''
            req.on('data', (chunk) => {
                reqData += chunk.toString()
            })

            req.on('end', () => {
                const prescriptionIndex = prescriptions.findIndex(p => p.id === id)
                if (prescriptionIndex === -1) {
                    const response = new ResData(404, 'Prescription not found!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                let body = {}
                if (reqData.length) {
                    try {
                        body = JSON.parse(reqData)
                    } catch (error) {
                        const response = new ResData(400, 'Invalid JSON format!')
                        res.writeHead(response.statusCode)
                        res.end(JSON.stringify(response))
                        return
                    }
                }
                const prescription = prescriptions[prescriptionIndex]
                if (!body.medical_record_id) {
                    const response = new ResData(400, 'Medical record ID is required!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (typeof body.medical_record_id !== 'string' || body.medical_record_id.trim() === '') {
                    const response = new ResData(400, 'Medical record ID must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const medicalRecord = medicalRecords.find(mr => mr.id === body.medical_record_id)
                if (!medicalRecord) {
                    const response = new ResData(400, 'Medical record with provided ID does not exist!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.medicine_id) {
                    const response = new ResData(400, 'Medicine ID is required!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (typeof body.medicine_id !== 'string' || body.medicine_id.trim() === '') {
                    const response = new ResData(400, 'Medicine ID must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                const medicine = medicines.find(m => m.id === body.medicine_id)
                if (!medicine) {
                    const response = new ResData(400, 'Medicine with provided ID does not exist!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.dosage) {
                    const response = new ResData(400, 'Dosage is required!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (typeof body.dosage !== 'string' || body.dosage.trim() === '') {
                    const response = new ResData(400, 'Dosage must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.frequency) {
                    const response = new ResData(400, 'Frequency is required!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (typeof body.frequency !== 'string' || body.frequency.trim() === '') {
                    const response = new ResData(400, 'Frequency must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (!body.duration) {
                    const response = new ResData(400, 'Duration is required!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }

                if (typeof body.duration !== 'string' || body.duration.trim() === '') {
                    const response = new ResData(400, 'Duration must be a non-empty string!')
                    res.writeHead(response.statusCode)
                    res.end(JSON.stringify(response))
                    return
                }
                prescription.medical_record_id = body.medical_record_id
                prescription.medicine_id = body.medicine_id
                prescription.dosage = body.dosage
                prescription.frequency = body.frequency
                prescription.duration = body.duration

                const response = new ResData(200, 'Prescription updated successfully!', prescription)
                res.writeHead(response.statusCode)
                res.end(JSON.stringify(response))
                return
            })
        } else {
            const response = new ResData(405, 'Method not allowed!')
            res.writeHead(response.statusCode)
            res.end(JSON.stringify(response))
            return
        }
    }

    else {
        const response = new ResData(404, 'Route not found!')
        res.writeHead(response.statusCode)
        res.end(JSON.stringify(response))
    }
})

server.listen(3000, () => {
    console.log("Hospital Management System running on http://localhost:3000");
})
